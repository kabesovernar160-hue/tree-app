import { GrammyError, type Bot, type InlineKeyboard } from 'grammy';
import { prisma } from '@tree/server';

const HOUR = 3_600_000;
const CHECK_INTERVAL_MS = 15 * 60_000;
const afterHours = Number(process.env.REMINDER_AFTER_HOURS) || 24;

/**
 * Раз в 15 минут ищем деревья, которые не поливали > REMINDER_AFTER_HOURS,
 * и шлём напоминание не чаще раза в REMINDER_AFTER_HOURS.
 * lastReminderAt сбрасывается при поливе (treeService.waterTree).
 */
export async function sendReminders(bot: Bot, keyboard: () => InlineKeyboard) {
  const threshold = new Date(Date.now() - afterHours * HOUR);
  const trees = await prisma.tree.findMany({
    where: {
      OR: [{ lastWateredAt: { lt: threshold } }, { lastWateredAt: null, createdAt: { lt: threshold } }],
      AND: [{ OR: [{ lastReminderAt: null }, { lastReminderAt: { lt: threshold } }] }],
    },
    include: { user: true },
    take: 500,
  });

  for (const tree of trees) {
    try {
      await bot.api.sendMessage(
        tree.user.telegramId.toString(),
        '🥀 Твоё дерево давно не поливали, оно начинает вянуть. Загляни и полей его!',
        { reply_markup: keyboard() },
      );
    } catch (e) {
      // 403 — пользователь заблокировал бота; помечаем, чтобы не долбить каждые 15 минут
      if (!(e instanceof GrammyError && e.error_code === 403)) console.error('Reminder failed', e);
    }
    await prisma.tree.update({ where: { id: tree.id }, data: { lastReminderAt: new Date() } });
  }
  if (trees.length) console.log(`Sent ${trees.length} reminders`);
}

export function startReminders(bot: Bot, keyboard: () => InlineKeyboard) {
  const run = () => sendReminders(bot, keyboard).catch((e) => console.error('Reminders job failed', e));
  run();
  setInterval(run, CHECK_INTERVAL_MS);
}
