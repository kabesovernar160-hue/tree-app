/**
 * Профиль игрока: инвентарь, магазин, ежедневный подарок, задания дня.
 * Правила (цены, награды, прогресс) — в @tree/shared; здесь только чтение/запись с защитой от гонок.
 */
import type { User } from '@prisma/client';
import {
  CONSUMABLE_IDS,
  dailyState,
  isDecorId,
  isQuestId,
  isShopItemId,
  questsFor,
  utcDay,
  type BuyRequest,
  type ConsumableId,
  type DecorId,
  type MeDto,
  type QuestId,
  type RewardResultDto,
} from '@tree/shared';
import { env, gameConfig } from '../config';
import { prisma, TX_OPTIONS } from '../db';
import { creditCoins, settleIncome } from '../economy';
import { HttpError } from '../errors';
import { listTrees, toDto } from './treeService';

export async function buildMe(userId: number, now: Date = new Date()): Promise<MeDto> {
  await settleIncome(userId, now);
  const [user, trees] = await Promise.all([prisma.user.findUniqueOrThrow({ where: { id: userId } }), listTrees(userId)]);
  const dtos = trees.map((t) => toDto(t, now));
  return {
    firstName: user.firstName ?? 'Садовник',
    photoUrl: user.photoUrl,
    coins: user.coins,
    treesPlanted: trees.length,
    bestStreak: trees.reduce((m, t) => Math.max(m, t.bestStreak), 0),
    devTools: env.devTools,
    inventory: { fertilizer: user.fertilizer, shield: user.shield },
    decor: user.decor.filter(isDecorId),
    shopPrices: { ...gameConfig.shopPrices },
    daily: { ...dailyState(user.lastDailyDate, user.dailyStreak, now, gameConfig), rewards: [...gameConfig.dailyRewards] },
    quests: questsFor(user, dtos, now, gameConfig),
    serverTime: now.toISOString(),
  };
}

// ---------- Магазин ----------

export function validateBuy(body: unknown): BuyRequest {
  const item = (body as Record<string, unknown> | null)?.item;
  if (!isShopItemId(item)) throw new HttpError(400, 'invalid', 'Неизвестный товар');
  return { item };
}

export async function buy(userId: number, { item }: BuyRequest, now: Date = new Date()): Promise<RewardResultDto> {
  await settleIncome(userId, now); // накопленный доход тоже можно тратить
  const price = gameConfig.shopPrices[item];
  const isConsumable = (CONSUMABLE_IDS as readonly string[]).includes(item);
  await prisma.$transaction(async (tx) => {
    // Условие в where — атомарная проверка баланса и «ещё не куплено» (параллельные запросы не уведут в минус)
    const res = await tx.user.updateMany({
      where: { id: userId, coins: { gte: price }, ...(isConsumable ? {} : { NOT: { decor: { has: item } } }) },
      data: isConsumable ? { [item as ConsumableId]: { increment: 1 } } : { decor: { push: item as DecorId } },
    });
    if (res.count === 0) {
      const u = await tx.user.findUniqueOrThrow({ where: { id: userId } });
      if (!isConsumable && u.decor.includes(item)) throw new HttpError(409, 'already_owned', 'Уже куплено');
      throw new HttpError(402, 'not_enough_coins', `Не хватает ${price - u.coins} монет`);
    }
    await creditCoins(userId, -price, 'shop_purchase', undefined, tx);
  }, TX_OPTIONS);
  return { reward: 0, me: await buildMe(userId, now) };
}

/** Списывает один расходник; false — его нет */
export async function takeItem(userId: number, item: ConsumableId): Promise<boolean> {
  const res = await prisma.user.updateMany({ where: { id: userId, [item]: { gt: 0 } }, data: { [item]: { decrement: 1 } } });
  return res.count === 1;
}

export async function returnItem(userId: number, item: ConsumableId): Promise<void> {
  await prisma.user.update({ where: { id: userId }, data: { [item]: { increment: 1 } } });
}

// ---------- Ежедневный подарок ----------

export async function claimDaily(userId: number, now: Date = new Date()): Promise<RewardResultDto> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const state = dailyState(user.lastDailyDate, user.dailyStreak, now, gameConfig);
  if (!state.available) throw new HttpError(409, 'already_claimed', 'Подарок уже получен сегодня');
  await prisma.$transaction(async (tx) => {
    // Если параллельный запрос уже забрал подарок, lastDailyDate изменилась — count = 0
    const res = await tx.user.updateMany({
      where: { id: userId, lastDailyDate: user.lastDailyDate },
      data: { lastDailyDate: utcDay(now), dailyStreak: state.streak },
    });
    if (res.count === 0) throw new HttpError(409, 'already_claimed', 'Подарок уже получен сегодня');
    await creditCoins(userId, state.reward, 'daily_gift', undefined, tx);
  }, TX_OPTIONS);
  return { reward: state.reward, me: await buildMe(userId, now) };
}

// ---------- Задания дня ----------

/** Переводит счётчики заданий на сегодняшний день (обнуляет вчерашние) */
async function ensureQuestDay(userId: number, now: Date) {
  const today = utcDay(now);
  await prisma.user.updateMany({
    where: { id: userId, OR: [{ questDate: null }, { questDate: { not: today } }] },
    data: { questDate: today, questWater: 0, questFertilize: 0, questClaimed: [] },
  });
}

/** +1 к счётчику задания (полив/удобрение) */
export async function bumpQuest(userId: number, counter: 'questWater' | 'questFertilize', now: Date) {
  await ensureQuestDay(userId, now);
  await prisma.user.update({ where: { id: userId }, data: { [counter]: { increment: 1 } } });
}

export async function claimQuest(userId: number, rawId: string, now: Date = new Date()): Promise<RewardResultDto> {
  if (!isQuestId(rawId)) throw new HttpError(404, 'not_found', 'Нет такого задания');
  const id: QuestId = rawId;
  await ensureQuestDay(userId, now);
  const [user, trees]: [User, Awaited<ReturnType<typeof listTrees>>] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    listTrees(userId),
  ]);
  const quest = questsFor(user, trees.map((t) => toDto(t, now)), now, gameConfig).find((q) => q.id === id)!;
  if (quest.claimed) throw new HttpError(409, 'already_claimed', 'Награда уже получена');
  if (!quest.done) throw new HttpError(400, 'not_done', 'Задание ещё не выполнено');
  await prisma.$transaction(async (tx) => {
    const res = await tx.user.updateMany({
      where: { id: userId, questDate: utcDay(now), NOT: { questClaimed: { has: id } } },
      data: { questClaimed: { push: id } },
    });
    if (res.count === 0) throw new HttpError(409, 'already_claimed', 'Награда уже получена');
    await creditCoins(userId, quest.reward, 'quest_reward', undefined, tx);
  }, TX_OPTIONS);
  return { reward: quest.reward, me: await buildMe(userId, now) };
}
