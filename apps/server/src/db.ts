import { PrismaClient } from '@prisma/client';

/**
 * SQLite допускает только одного писателя. С пулом из нескольких соединений параллельные
 * интерактивные транзакции (начисление дохода при одновременных /api/park и /api/me) упираются
 * в блокировку и падают по таймауту. Поэтому для SQLite — одно соединение: запросы идут по очереди.
 */
function databaseUrl(): string | undefined {
  const url = process.env.DATABASE_URL;
  if (!url?.startsWith('file:') || /[?&]connection_limit=/.test(url)) return url;
  return `${url}${url.includes('?') ? '&' : '?'}connection_limit=1`;
}

export const prisma = new PrismaClient({ datasourceUrl: databaseUrl() });
