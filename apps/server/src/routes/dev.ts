/**
 * Панель разработчика для бета-теста: POST /api/dev { action, ... }.
 * Работает ТОЛЬКО при DEV_TOOLS=true. Действует лишь на деревья/баланс самого пользователя.
 */
import type { FastifyInstance } from 'fastify';
import { utcDay, type DevAction } from '@tree/shared';
import { env, gameConfig } from '../config';
import { prisma } from '../db';
import { creditCoins, settleIncome } from '../economy';
import { HttpError } from '../errors';
import { upsertUser } from '../services/userService';
import { getTree } from '../services/treeService';

const H = 3_600_000;
const shift = (d: Date | null, ms: number) => (d ? new Date(d.getTime() - ms) : null);

function parse(body: unknown): DevAction {
  const b = (body ?? {}) as Record<string, unknown>;
  const int = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
  switch (b.action) {
    case 'coins': if (int(b.amount, -1_000_000, 1_000_000) && b.amount !== 0) return { action: 'coins', amount: b.amount as number }; break;
    case 'skip': if (int(b.hours, 1, 24 * 30)) return { action: 'skip', hours: b.hours as number }; break;
    case 'ready': case 'grow': case 'thirsty': if (int(b.treeId, 1, Number.MAX_SAFE_INTEGER)) return { action: b.action, treeId: b.treeId as number }; break;
    case 'reset': return { action: 'reset' };
    case 'items': return { action: 'items' };
    case 'newday': return { action: 'newday' };
  }
  throw new HttpError(400, 'invalid', 'Неверное dev-действие');
}

export async function devRoutes(app: FastifyInstance) {
  app.post('/api/dev', async (req) => {
    if (!env.devTools) throw new HttpError(403, 'forbidden', 'Панель разработчика выключена');
    const act = parse(req.body);
    const user = await upsertUser(req.tgUser);
    const now = new Date();

    switch (act.action) {
      case 'coins': {
        const u = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
        const amount = Math.max(act.amount, -u.coins); // баланс не уходит в минус
        if (amount !== 0) await creditCoins(user.id, amount, 'dev_grant');
        break;
      }
      case 'skip': {
        // «Перемотка времени»: сдвигаем все отметки времени назад — как будто прошло N часов.
        // Доход за это время начислится при следующем чтении (incomeAt тоже сдвигается).
        await settleIncome(user.id, now);
        const ms = act.hours * H;
        const trees = await prisma.tree.findMany({ where: { userId: user.id } });
        for (const t of trees) {
          const lastWateredAt = shift(t.lastWateredAt, ms);
          await prisma.tree.update({
            where: { id: t.id },
            data: {
              lastWateredAt,
              plantedAt: shift(t.plantedAt, ms)!,
              incomeAt: shift(t.incomeAt, ms)!,
              lastReminderAt: shift(t.lastReminderAt, ms),
              lastStreakDate: t.lastStreakDate && lastWateredAt ? utcDay(lastWateredAt) : t.lastStreakDate,
            },
          });
        }
        break;
      }
      case 'ready': {
        const t = await getTree(user.id, act.treeId);
        if (t.lastWateredAt) {
          await prisma.tree.update({ where: { id: t.id }, data: { lastWateredAt: new Date(now.getTime() - gameConfig.waterCooldownHours * H) } });
        }
        break;
      }
      case 'grow': {
        const t = await getTree(user.id, act.treeId);
        const next = gameConfig.stageThresholds.find((x) => x > t.growthPoints);
        if (next !== undefined) await prisma.tree.update({ where: { id: t.id }, data: { growthPoints: next } });
        break;
      }
      case 'thirsty': {
        const t = await getTree(user.id, act.treeId);
        await settleIncome(user.id, now);
        await prisma.tree.update({ where: { id: t.id }, data: { lastWateredAt: new Date(now.getTime() - 60 * H), lastReminderAt: null } });
        break;
      }
      case 'reset': {
        await prisma.$transaction([
          prisma.tree.deleteMany({ where: { userId: user.id } }),
          prisma.coinTransaction.deleteMany({ where: { userId: user.id } }),
          prisma.user.update({
            where: { id: user.id },
            data: {
              coins: 0, fertilizer: 0, shield: 0, decor: [], lastDailyDate: null, dailyStreak: 0,
              questDate: null, questWater: 0, questFertilize: 0, questClaimed: [],
            },
          }),
        ]);
        break;
      }
      case 'items': {
        await prisma.user.update({ where: { id: user.id }, data: { fertilizer: { increment: 5 }, shield: { increment: 2 } } });
        break;
      }
      case 'newday': {
        // Как будто наступил новый день: подарок снова доступен (серия продолжается), задания обнулены,
        // удобрять снова можно
        const yesterday = utcDay(new Date(now.getTime() - 24 * H));
        const u = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
        await prisma.user.update({
          where: { id: user.id },
          data: {
            lastDailyDate: u.lastDailyDate ? yesterday : null,
            questDate: null, questWater: 0, questFertilize: 0, questClaimed: [],
          },
        });
        await prisma.tree.updateMany({ where: { userId: user.id }, data: { lastFertilizedAt: null } });
        break;
      }
    }
    return { ok: true };
  });
}
