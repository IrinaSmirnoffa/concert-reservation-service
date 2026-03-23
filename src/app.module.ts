import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ReservationModule } from './reservation/reservation.module';
import { AppConfigModule } from './config/config.module';

@Module({
  imports: [
    AppConfigModule,
    ConfigModule,
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DATABASE_HOST', 'postgres'),
        port: configService.get<number>('DATABASE_PORT', 5432),
        username: configService.get<string>('DATABASE_USER', 'postgres'),
        password: configService.get<string>('DATABASE_PASSWORD', 'password'),
        database: configService.get<string>(
          'DATABASE_NAME',
          'concert_reservation',
        ),
        entities: ['dist/**/*.entity{.ts,.js}'],
        synchronize:
          configService.get<string>('NODE_ENV', 'development') !== 'production',
        logging:
          configService.get<string>('NODE_ENV', 'development') ===
          'development',
        extra: {
          max: configService.get<number>('DATABASE_MAX_CONNECTIONS', 50),
          min: configService.get<number>('DATABASE_MIN_CONNECTIONS', 5),
          idleTimeoutMillis: configService.get<number>(
            'DATABASE_IDLE_TIMEOUT_MS',
            30000,
          ),
        },
      }),
    }),
    ReservationModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
