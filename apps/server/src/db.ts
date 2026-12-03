import { PrismaClient } from '@prisma/client';

/**
 * Postgres (Neon). На Vercel каждая функция — отдельный процесс, поэтому:
 * - через пулер Neon (хост с «-pooler») Prisma нужен pgbouncer=true;
 * - одно соединение на инстанс функции (connection_limit=1), пул держит Neon.
 */
function databaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return raw;
  try {
    const url = new URL(raw);
    if (url.hostname.includes('-pooler') && !url.searchParams.has('pgbouncer')) url.searchParams.set('pgbouncer', 'true');
    if (process.env.VERCEL && !url.searchParams.has('connection_limit')) url.searchParams.set('connection_limit', '1');
    return url.toString();
  } catch {
    return raw;
  }
}

/** Переиспользуем клиент между вызовами функции в одном инстансе */
const g = globalThis as unknown as { __prisma?: PrismaClient };
export const prisma = g.__prisma ?? (g.__prisma = new PrismaClient({ datasourceUrl: databaseUrl() }));

/**
 * Параметры интерактивных транзакций. На Vercel пул — одно соединение на инстанс, параллельные
 * запросы ждут его по очереди; дефолтных 2 с ожидания (maxWait) на холодном старте не хватает.
 */
export const TX_OPTIONS = { maxWait: 10_000, timeout: 15_000 } as const;
