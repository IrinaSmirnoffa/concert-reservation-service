import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReservationService } from './reservation.service';
import { ReservationController } from './reservation.controller';
import { Reservation } from './reservation.entity';
import { RabbitMQService } from './rabbitmq.service';
import { RedisService } from './redis.service';

@Module({
  imports: [TypeOrmModule.forFeature([Reservation])],
  providers: [ReservationService, RabbitMQService, RedisService],
  controllers: [ReservationController],
})
export class ReservationModule {}
