// Продакшен: один процесс = API + статика Mini App + бот через webhook.
import { createHash } from 'node:crypto';
import { webhookCallback } from 'grammy';
import { buildApp } from '@tree/server/app';
import { env } from '@tree/server/config';
import { createBot } from './bot';
import { startReminders } from './reminders';

const publicUrl = (process.env.WEBAPP_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, '');
if (!env.botToken || !publicUrl.startsWith('https://')) {
  console.error('BOT_TOKEN and WEBAPP_URL (https) are required');
  process.exit(1);
}

const { bot, keyboard } = createBot(env.botToken, publicUrl);
const secret = createHash('sha256').update(env.botToken).digest('hex').slice(0, 32);
const path = `/telegram/${secret}`;

const app = await buildApp();
app.post(path, webhookCallback(bot, 'fastify', { secretToken: secret }));
await app.listen({ port: env.port, host: '0.0.0.0' });

await bot.init();
await bot.api.setWebhook(`${publicUrl}${path}`, { secret_token: secret });
await bot.api.setChatMenuButton({ menu_button: { type: 'web_app', text: 'Дерево', web_app: { url: publicUrl } } });
console.log(`Bot @${bot.botInfo.username} webhook set, Mini App: ${publicUrl}`);
startReminders(bot, keyboard);
