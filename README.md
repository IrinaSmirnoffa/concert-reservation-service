# Concert Reservation Service

A NestJS application for reserving concert seats with high concurrency support.

## Features

- POST /reserve endpoint to reserve seats
- Prevents double booking using PostgreSQL unique constraints
- Handles race conditions with database-level locking

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Set up PostgreSQL database:
   - Create a database named `concert_reservation`
   - Update the connection details in `src/app.module.ts` if necessary

3. Run the application:
   ```bash
   npm run start:dev
   ```

## API

### POST /reserve

Reserve a seat for a user.

**Request Body:**

```json
{
  "user_id": "string",
  "seat_id": "string"
}
```

**Response:**

- Success: `{ "success": true, "message": "Reservation successful" }`
- Failure: `{ "success": false, "message": "Seat already reserved" }`

## Load Testing

To simulate high concurrency, use a tool like Apache Bench:

```bash
ab -n 1000 -c 10 -p payload.json -T application/json http://localhost:3000/reserve
```

Where `payload.json` contains the request body.

Переменные окружения:

- `RABBITMQ_URL` (default `amqp://localhost`)
- `RESERVATION_QUEUE_NAME` (default `reservation_queue`)
- `RABBITMQ_PREFETCH` (default `20`)
- `DATABASE_MAX_CONNECTIONS` (default `50`)
- `DATABASE_MIN_CONNECTIONS` (default `5`)
- `DATABASE_IDLE_TIMEOUT_MS` (default `30000`)
- `REDIS_HOST` (default `redis`)
- `REDIS_PORT` (default `6379`)

### .env

Создайте локальный `.env` (или `.env.local`) на основе `.env.example`:

```bash
cp .env.example .env
```

Параметры поддерживаемые в `.env`:

- DATABASE_HOST
- DATABASE_PORT
- DATABASE_USER
- DATABASE_PASSWORD
- DATABASE_NAME
- DATABASE_MAX_CONNECTIONS
- DATABASE_MIN_CONNECTIONS
- DATABASE_IDLE_TIMEOUT_MS
- RABBITMQ_URL
- RESERVATION_QUEUE_NAME
- RABBITMQ_PREFETCH
- REDIS_HOST
- REDIS_PORT
- PORT
- NODE_ENV

## Smooth DB write queue (RabbitMQ + Redis)

Сервис теперь отправляет резервирования сначала в очередь RabbitMQ (в `reservation_queue`), а затем консюмер обрабатывает их пакетами.

**Дополнительный слой защиты:** Перед записью в БД проверяется и резервируется место в Redis (set `reserved_seats`). Это предотвращает двойные бронирования на уровне быстрого кэша.

Пример запуска:

```bash
RABBITMQ_URL=amqp://localhost RABBITMQ_PREFETCH=50 REDIS_HOST=localhost npm run start:dev
```

API теперь на `POST /reserve` возвращает:

- `{success: true, message: 'Queued for reservation'}`
- `{success: false, message: 'Queue unavailable, try again later'}`

Консумер обрабатывает блокировку в БД, чтобы избежать двойных резервов через уникальный `seat_id`.

## Database Choice

PostgreSQL was chosen over Redis because:

- ACID transactions ensure data consistency
- Unique constraints prevent race conditions at the database level
- Better for relational data and complex queries if needed in the future
  $ yarn run test

# e2e tests

$ yarn run test:e2e

# test coverage

$ yarn run test:cov

````

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ yarn install -g @nestjs/mau
$ mau deploy
````

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
