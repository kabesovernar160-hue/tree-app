/**
 * Экономика на сервере: операции с балансом. Сами формулы (цены, доход) — в @tree/shared (economy.ts).
 *
 * Доход «капает» сам: при каждом чтении парка/профиля и перед поливом вызывается settleIncome —
 * начисляет всё, что деревья заработали с прошлого раза (incomeAt), дробный остаток копится в incomeCarry.
 */
import type { Prisma } from '@prisma/client';
import { incomeBetween } from '@tree/shared';
import { gameConfig } from '../config';
import { prisma, TX_OPTIONS } from '../db';

export type CoinReason = 'tree_income' | 'seed_purchase' | 'shop_purchase' | 'daily_gift' | 'quest_reward' | 'dev_grant';

type Tx = Prisma.TransactionClient;

/** Атомарно меняет баланс и пишет запись в историю. amount > 0 — начисление, < 0 — списание. */
export async function creditCoins(userId: number, amount: number, reason: CoinReason, treeId?: number, tx: Tx = prisma) {
  if (!Number.isInteger(amount) || amount === 0) throw new Error('amount must be a non-zero integer');
  const user = await tx.user.update({ where: { id: userId }, data: { coins: { increment: amount } } });
  await tx.coinTransaction.create({ data: { userId, amount, reason, treeId } });
  return user.coins;
}

/** Начисляет накопленный доход всех деревьев пользователя. Возвращает, сколько монет начислено. */
export async function settleIncome(userId: number, now: Date = new Date()): Promise<number> {
  return prisma.$transaction(async (tx) => {
    const trees = await tx.tree.findMany({ where: { userId } });
    let total = 0;
    for (const t of trees) {
      if (t.incomeAt >= now) continue;
      const raw = incomeBetween({ ...t, createdAt: t.plantedAt }, t.incomeAt, now, gameConfig) + t.incomeCarry;
      const whole = Math.floor(raw);
      // Условие по incomeAt защищает от двойного начисления параллельными запросами
      const res = await tx.tree.updateMany({
        where: { id: t.id, incomeAt: t.incomeAt },
        data: { incomeAt: now, incomeCarry: raw - whole },
      });
      if (res.count === 1 && whole > 0) {
        await creditCoins(userId, whole, 'tree_income', t.id, tx);
        total += whole;
      }
    }
    return total;
  }, TX_OPTIONS);
}
