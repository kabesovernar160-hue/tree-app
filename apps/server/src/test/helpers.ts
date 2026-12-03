import { execSync } from 'node:child_process';
import { createHmac, randomBytes } from 'node:crypto';
import { resolve } from 'node:path';

export const TEST_TOKEN = '123456:TEST';

/**
 * Тестам нужен Postgres. По умолчанию — локальный (docker compose up -d db),
 * иначе задайте TEST_DATABASE_URL. Каждый тестовый файл получает свою пустую схему.
 * Вызывать ДО импорта модулей сервера.
 */
export function setupTestEnv() {
  const base = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/tree';
  const url = new URL(base);
  url.searchParams.set('schema', `test_${randomBytes(4).toString('hex')}`);
  process.env.DATABASE_URL = url.toString();
  process.env.BOT_TOKEN = TEST_TOKEN;
  process.env.DEV_AUTH_BYPASS = 'false';
  execSync('npx prisma migrate deploy', {
    cwd: resolve(import.meta.dirname, '../..'),
    env: process.env,
    stdio: 'ignore',
  });
}

/** Подписанный initData, как его отдаёт Telegram */
export function initDataFor(user: { id: number; first_name?: string; photo_url?: string }) {
  const fields: Record<string, string> = {
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: 'test',
    user: JSON.stringify(user),
  };
  const dcs = Object.keys(fields).sort().map((k) => `${k}=${fields[k]}`).join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(TEST_TOKEN).digest();
  const hash = createHmac('sha256', secret).update(dcs).digest('hex');
  return `tma ${new URLSearchParams({ ...fields, hash }).toString()}`;
}
