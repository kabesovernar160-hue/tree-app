import { Bot, InlineKeyboard } from 'grammy';
import { startReminders } from './reminders';

const token = process.env.BOT_TOKEN;
const webAppUrl = process.env.WEBAPP_URL;
if (!token || !webAppUrl) {
  console.error('BOT_TOKEN and WEBAPP_URL are required');
  process.exit(1);
}

const bot = new Bot(token);

export const openTreeKeyboard = () => new InlineKeyboard().webApp('🌳 Открыть дерево', webAppUrl);

bot.command('start', (ctx) =>
  ctx.reply(
    `Привет, ${ctx.from?.first_name ?? 'садовник'}! 🌱\n\n` +
      'У тебя есть своё дерево. Поливай его, и оно вырастет из семечка в большое дерево. ' +
      'Если забыть про него больше чем на сутки, оно начнёт вянуть.',
    { reply_markup: openTreeKeyboard() },
  ),
);

bot.catch((err) => console.error('Bot error:', err.error));

startReminders(bot, openTreeKeyboard);
bot.start({ onStart: (me) => console.log(`Bot @${me.username} started`) });
