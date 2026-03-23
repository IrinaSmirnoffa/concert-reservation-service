import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reservation } from './reservation.entity';
import { RabbitMQService } from './rabbitmq.service';
import { RedisService } from './redis.service';

@Injectable()
export class ReservationService implements OnModuleInit {
  private readonly logger = new Logger(ReservationService.name);

  constructor(
    @InjectRepository(Reservation)
    private reservationRepository: Repository<Reservation>,
    private rabbitMQService: RabbitMQService,
    private redisService: RedisService,
  ) {}

  async onModuleInit() {
    await this.rabbitMQService.consume(async (payload) => {
      if (!payload?.userId || !payload?.seatId) {
        this.logger.warn(
          'Invalid payload in reservation queue',
          JSON.stringify(payload),
        );
        return;
      }
      await this.processReservation(payload.userId, payload.seatId);
    });
  }

  async reserve(
    userId: string,
    seatId: string,
  ): Promise<{ success: boolean; message: string }> {
    try {
      await this.rabbitMQService.sendToQueue({ userId, seatId });
      return { success: true, message: 'Queued for reservation' };
    } catch (error) {
      this.logger.error('Failed to push reservation to queue', error as Error);
      return { success: false, message: 'Queue unavailable, try again later' };
    }
  }

  private async processReservation(
    userId: string,
    seatId: string,
  ): Promise<{ success: boolean; message: string }> {
    const isRedisSeatReserved = await this.redisService.isSeatReserved(seatId);
    if (isRedisSeatReserved) {
      this.logger.warn(`Seat ${seatId} already reserved in Redis`);
      return { success: false, message: 'Seat already reserved' };
    }

    return this.reservationRepository.manager
      .transaction(async (manager) => {
        const reservation = manager.create(Reservation, {
          user_id: userId,
          seat_id: seatId,
        });

        await manager.save(reservation);
        await this.redisService.addReservedSeat(seatId);
        this.logger.log(`Reservation successful ${userId} -> ${seatId}`);
        return { success: true, message: 'Reservation successful' };
      })
      .catch((error) => {
        this.logger.error(`DB transaction failed for ${seatId}`, error);
        throw error;
      });
  }
}
