// Локальная разработка: long polling.
import { createBot } from './bot';
import { startReminders } from './reminders';

const token = process.env.BOT_TOKEN;
const webAppUrl = process.env.WEBAPP_URL;
if (!token || !webAppUrl) {
  console.error('BOT_TOKEN and WEBAPP_URL are required');
  process.exit(1);
}

const { bot, keyboard } = createBot(token, webAppUrl);
startReminders(bot, keyboard);
await bot.api.deleteWebhook();
bot.start({ onStart: (me) => console.log(`Bot @${me.username} started (polling)`) });
