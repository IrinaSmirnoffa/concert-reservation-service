import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private redis: Redis;

  private readonly host = process.env.REDIS_HOST || 'localhost';
  private readonly port = Number(process.env.REDIS_PORT || 6379);
  private readonly reservedSeatsKey = 'reserved_seats';

  onModuleInit() {
    this.redis = new Redis({
      host: this.host,
      port: this.port,
      maxRetriesPerRequest: 3,
      lazyConnect: true,
    });

    this.redis.on('connect', () =>
      this.logger.log(`Connected to Redis at ${this.host}:${this.port}`),
    );
    this.redis.on('error', (err) =>
      this.logger.error('Redis connection error', err),
    );
  }

  async onModuleDestroy() {
    this.logger.log('Closing Redis connection');
    await this.redis?.quit();
  }

  /**
   * check if seat is reserved
   */
  async isSeatReserved(seatId: string): Promise<boolean> {
    try {
      const result = await this.redis.sismember(this.reservedSeatsKey, seatId);
      return result === 1;
    } catch (error) {
      this.logger.error(
        `Failed to check if seat ${seatId} is reserved`,
        error as Error,
      );
      return false; // Assume not reserved on error
    }
  }

  /**
   * Add a reserved seat to Redis.
   */
  async addReservedSeat(seatId: string): Promise<void> {
    try {
      await this.redis.sadd(this.reservedSeatsKey, seatId);
    } catch (error) {
      this.logger.error(
        `Failed to add reserved seat ${seatId}`,
        error as Error,
      );
    }
  }

  /**
   * Remove a seat from reserved list (if needed for rollback).
   */
  async releaseSeat(seatId: string): Promise<void> {
    try {
      await this.redis.srem(this.reservedSeatsKey, seatId);
    } catch (error) {
      this.logger.error(`Failed to release seat ${seatId}`, error as Error);
    }
  }

  /**
   * Get all reserved seats.
   */
  async getReservedSeats(): Promise<string[]> {
    try {
      return await this.redis.smembers(this.reservedSeatsKey);
    } catch (error) {
      this.logger.error('Failed to get reserved seats', error as Error);
      return [];
    }
  }
}
