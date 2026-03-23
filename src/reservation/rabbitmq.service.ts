import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import * as amqp from 'amqplib';

@Injectable()
export class RabbitMQService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMQService.name);
  private connection: amqp.ChannelModel;
  private channel: amqp.Channel;

  private readonly url = process.env.RABBITMQ_URL || 'amqp://localhost';
  private readonly queue =
    process.env.RESERVATION_QUEUE_NAME || 'reservation_queue';
  private readonly prefetch = Number(process.env.RABBITMQ_PREFETCH || 20);

  async onModuleInit() {
    this.logger.log(`Connecting to RabbitMQ at ${this.url}`);

    this.connection = await amqp.connect(this.url);
    this.channel = await this.connection.createChannel();

    await this.channel.assertQueue(this.queue, { durable: true });
    await this.channel.prefetch(this.prefetch);

    this.logger.log(
      `RabbitMQ queue ${this.queue} ready (prefetch ${this.prefetch})`,
    );
  }

  async onModuleDestroy() {
    this.logger.log('Closing RabbitMQ connection');
    await this.channel?.close();
    await this.connection?.close();
  }

  sendToQueue(payload: Record<string, any>) {
    if (!this.channel) {
      throw new Error('RabbitMQ channel is not initialized');
    }

    const sent = this.channel.sendToQueue(
      this.queue,
      Buffer.from(JSON.stringify(payload)),
      { persistent: true },
    );

    if (!sent) {
      this.logger.warn('sendToQueue returned false, write buffer is full');
    }

    return sent;
  }

  async consume(onMessage: (payload: Record<string, any>) => Promise<void>) {
    if (!this.channel) {
      throw new Error('RabbitMQ channel is not initialized');
    }

    await this.channel.consume(
      this.queue,
      async (msg) => {
        if (!msg) {
          return;
        }

        let payload: Record<string, any>;
        try {
          payload = JSON.parse(msg.content.toString('utf8'));
          await onMessage(payload);
          this.channel.ack(msg);
        } catch (err) {
          this.logger.error('Failed to process message', err as Error);
          this.channel.nack(msg, false, false);
        }
      },
      { noAck: false },
    );
  }
}
