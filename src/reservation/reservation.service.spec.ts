import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ReservationService } from './reservation.service';
import { RabbitMQService } from './rabbitmq.service';
import { RedisService } from './redis.service';
import { Reservation } from './reservation.entity';

const mockRepository = {
  manager: {
    transaction: jest.fn().mockImplementation(async (fn) =>
      fn({
        findOne: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockReturnValue({}),
        save: jest.fn().mockResolvedValue({}),
      }),
    ),
  },
};

const mockRabbit = {
  sendToQueue: jest.fn().mockResolvedValue(true),
  consume: jest.fn().mockResolvedValue(undefined),
};

const mockRedis = {
  checkAndReserveSeat: jest.fn().mockResolvedValue(true),
  releaseSeat: jest.fn().mockResolvedValue(undefined),
};

describe('ReservationService', () => {
  let service: ReservationService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReservationService,
        { provide: getRepositoryToken(Reservation), useValue: mockRepository },
        { provide: RabbitMQService, useValue: mockRabbit },
        { provide: RedisService, useValue: mockRedis },
      ],
    }).compile();

    service = module.get<ReservationService>(ReservationService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
