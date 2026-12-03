import { Bot, InlineKeyboard } from 'grammy';

export function createBot(token: string, webAppUrl: string) {
  const bot = new Bot(token);
  const keyboard = () => new InlineKeyboard().webApp('🌳 Открыть парк', webAppUrl);

  bot.command('start', (ctx) =>
    ctx.reply(
      `Привет, ${ctx.from?.first_name ?? 'садовник'}! 🌱\n\n` +
        'Здесь у тебя будет свой парк. Сажай деревья: дуб, сакуру, ель или яблоню, ' +
        'давай им имена и поливай. Они вырастут из семечка в большие деревья. ' +
        'Если забыть про дерево больше чем на сутки, оно начнёт вянуть, и я напомню.',
      { reply_markup: keyboard() },
    ),
  );
  bot.catch((err) => console.error('Bot error:', err.error));
  return { bot, keyboard };
}
