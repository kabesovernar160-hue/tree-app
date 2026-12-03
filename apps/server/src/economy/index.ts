/**
 * Экономика: ЕДИНСТВЕННОЕ место, где решается, сколько монет и за что получает пользователь.
 *
 * Этап 2: только задел. Формула заработка — заглушка (0), начисления никто не вызывает.
 * Следующий этап (ROADMAP): реальная формула + периодическое начисление.
 */
import type { Tree } from '@prisma/client';
import { prisma } from '../db';

export type CoinReason = 'tree_income' | 'bonus';

/** Сколько монет дерево приносит в день. ЗАГЛУШКА — формулу менять только здесь. */
export function calculateDailyIncome(_tree: Pick<Tree, 'species' | 'stage' | 'streak'>): number {
  return 0;
}

/** Атомарно меняет баланс и пишет запись в историю. amount > 0 — начисление, < 0 — списание. */
export async function creditCoins(userId: number, amount: number, reason: CoinReason, treeId?: number) {
  if (!Number.isInteger(amount) || amount === 0) throw new Error('amount must be a non-zero integer');
  const [user] = await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { coins: { increment: amount } } }),
    prisma.coinTransaction.create({ data: { userId, amount, reason, treeId } }),
  ]);
  return user.coins;
}
