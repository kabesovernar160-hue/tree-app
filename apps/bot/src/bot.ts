import { Bot, InlineKeyboard } from 'grammy';

export function createBot(token: string, webAppUrl: string) {
  const bot = new Bot(token);
  const keyboard = () => new InlineKeyboard().webApp('🌳 Открыть дерево', webAppUrl);

  bot.command('start', (ctx) =>
    ctx.reply(
      `Привет, ${ctx.from?.first_name ?? 'садовник'}! 🌱\n\n` +
        'У тебя есть своё дерево. Поливай его, и оно вырастет из семечка в большое дерево. ' +
        'Если забыть про него больше чем на сутки, оно начнёт вянуть.',
      { reply_markup: keyboard() },
    ),
  );
  bot.catch((err) => console.error('Bot error:', err.error));
  return { bot, keyboard };
}
