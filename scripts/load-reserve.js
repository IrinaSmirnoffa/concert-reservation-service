#!/usr/bin/env node
const { env, exit } = process;

const TARGET_URL = env.TARGET_URL || 'http://localhost:3000/reserve';
const CONCURRENCY = Number(env.CONCURRENCY || '50000');
const TOTAL = Number(env.TOTAL || `${CONCURRENCY}`);
const SEAT_COUNT = Number(env.SEAT_COUNT || '1000');

if (!global.fetch) {
  console.error('Node 18+ required for built-in fetch.');
  exit(1);
}

function randomId(prefix, i) {
  return `${prefix}-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 8)}`;
}

async function sendOne(i) {
  const body = {
    user_id: randomId('user', i),
    seat_id: randomId('seat', i % SEAT_COUNT),
  };

  const res = await fetch(TARGET_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  return {
    status: res.status,
    ok: res.ok,
    text,
    body,
  };
}

async function main() {
  console.log('Запуск нагрузочного теста на резервирование');
  console.log(`URL: ${TARGET_URL}`);
  console.log(`Всего запросов: ${TOTAL}`);
  console.log(`Одновременно: ${CONCURRENCY}`);

  if (TOTAL < CONCURRENCY) {
    console.error('TOTAL не может быть меньше CONCURRENCY');
    exit(1);
  }

  const start = Date.now();
  const promises = [];

  for (let i = 0; i < CONCURRENCY; i += 1) {
    promises.push(sendOne(i));
  }

  const settled = await Promise.allSettled(promises);
  const duration = (Date.now() - start) / 1000;

  const success = settled.filter(
    (r) => r.status === 'fulfilled' && r.value.ok,
  ).length;
  const failed = settled.length - success;
  const badStatuses = {};

  settled.forEach((item) => {
    if (item.status !== 'fulfilled') {
      badStatuses.NETWORK = (badStatuses.NETWORK || 0) + 1;
      return;
    }
    if (!item.value.ok) {
      badStatuses[item.value.status] =
        (badStatuses[item.value.status] || 0) + 1;
    }
  });

  console.log('--- Результаты ---');
  console.log(`Успешно (2xx): ${success}`);
  console.log(`Неуспешно: ${failed}`);
  console.log(`Разбивка по статусам: ${JSON.stringify(badStatuses)}`);
  console.log(`Общее время: ${duration.toFixed(2)} сек`);
  console.log(
    `Средняя задержка (прибл.): ${((duration * 1000) / settled.length).toFixed(2)} мс`,
  );

  if (failed > 0) {
    console.warn(
      'Некоторые запросы завершились с ошибкой. Проверьте лог приложения/базу данных.',
    );
  }
}

main().catch((err) => {
  console.error('Ошибка выполнения:', err);
  exit(1);
});
