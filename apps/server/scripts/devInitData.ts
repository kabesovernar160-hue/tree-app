/**
 * Генерирует initData, подписанный BOT_TOKEN из .env, — для проверки настоящей
 * HMAC-авторизации без Telegram (DEV_AUTH_BYPASS=false).
 *   npm run dev:initdata [telegramId]
 * Печатает заголовок для curl и URL для браузера.
 */
import { createHmac } from 'node:crypto';

const token = process.env.BOT_TOKEN;
if (!token) {
  console.error('BOT_TOKEN is required');
  process.exit(1);
}
const id = Number(process.argv[2] ?? 1);
const fields: Record<string, string> = {
  auth_date: String(Math.floor(Date.now() / 1000)),
  query_id: 'dev',
  user: JSON.stringify({ id, first_name: 'Dev', username: 'dev' }),
};
const dataCheckString = Object.keys(fields).sort().map((k) => `${k}=${fields[k]}`).join('\n');
const secret = createHmac('sha256', 'WebAppData').update(token).digest();
const hash = createHmac('sha256', secret).update(dataCheckString).digest('hex');
const initData = new URLSearchParams({ ...fields, hash }).toString();

console.log(`Authorization: tma ${initData}\n`);
console.log(`http://localhost:5173/#tgWebAppData=${encodeURIComponent(initData)}&tgWebAppVersion=8.0&tgWebAppPlatform=unknown`);
