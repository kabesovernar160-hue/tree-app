import { GrammyError, type Bot, type InlineKeyboard } from 'grammy';
import { prisma } from '@tree/server';
import { reminderText } from './reminderText';

const HOUR = 3_600_000;
const CHECK_INTERVAL_MS = 15 * 60_000;
const afterHours = Number(process.env.REMINDER_AFTER_HOURS) || 24;

/**
 * Раз в 15 минут ищем деревья без полива дольше REMINDER_AFTER_HOURS, которым ещё не напоминали
 * (lastReminderAt сбрасывается при поливе). Одному пользователю — одно сообщение со всеми такими деревьями.
 */
export async function sendReminders(bot: Bot, keyboard: () => InlineKeyboard): Promise<number> {
  const threshold = new Date(Date.now() - afterHours * HOUR);
  const trees = await prisma.tree.findMany({
    where: {
      OR: [{ lastWateredAt: { lt: threshold } }, { lastWateredAt: null, plantedAt: { lt: threshold } }],
      AND: [{ OR: [{ lastReminderAt: null }, { lastReminderAt: { lt: threshold } }] }],
    },
    include: { user: { select: { telegramId: true } } },
    orderBy: [{ userId: 'asc' }, { slotIndex: 'asc' }],
    take: 1000,
  });

  const byUser = new Map<bigint, typeof trees>();
  for (const t of trees) byUser.set(t.user.telegramId, [...(byUser.get(t.user.telegramId) ?? []), t]);

  for (const [telegramId, userTrees] of byUser) {
    try {
      await bot.api.sendMessage(telegramId.toString(), reminderText(userTrees), { reply_markup: keyboard() });
    } catch (e) {
      // 403 — пользователь заблокировал бота: всё равно помечаем, чтобы не повторять каждые 15 минут
      if (!(e instanceof GrammyError && e.error_code === 403)) console.error('Reminder failed', e);
    }
    await prisma.tree.updateMany({ where: { id: { in: userTrees.map((t) => t.id) } }, data: { lastReminderAt: new Date() } });
  }
  if (byUser.size) console.log(`Sent reminders to ${byUser.size} users`);
  return byUser.size;
}

export function startReminders(bot: Bot, keyboard: () => InlineKeyboard) {
  const run = () => sendReminders(bot, keyboard).catch((e) => console.error('Reminders job failed', e));
  run();
  setInterval(run, CHECK_INTERVAL_MS);
}
