import { Prisma, type Tree } from '@prisma/client';
import {
  applyFertilizer,
  applyWatering,
  brokenStreak,
  computeTreeState,
  CooldownError,
  fertilizeAvailableAt,
  FertilizeCooldownError,
  incomePerHourNow,
  isPremiumSpecies,
  isSpeciesId,
  PREMIUM_SPECIES_IDS,
  premiumSeedPrice,
  REGULAR_SPECIES_IDS,
  seedPrice,
  STAGE_NAMES,
  type PremiumSpeciesId,
  type RegularSpeciesId,
  type PlantRequest,
  type TreeDto,
  type WaterResultDto,
} from '@tree/shared';
import { env, gameConfig } from '../config';
import { prisma, TX_OPTIONS } from '../db';
import { creditCoins, settleIncome } from '../economy';
import { HttpError } from '../errors';
import { bumpQuest, returnItem, takeItem } from './playerService';

/** Prisma Tree → TreeRecord для чистой логики */
const record = (t: Tree) => ({ ...t, createdAt: t.plantedAt });

export function toDto(t: Tree, now: Date): TreeDto {
  const s = computeTreeState(record(t), now, gameConfig);
  const fertilizeAt = fertilizeAvailableAt(record(t), now, gameConfig);
  return {
    id: t.id,
    species: isSpeciesId(t.species) ? t.species : 'oak',
    name: t.name,
    slotIndex: t.slotIndex,
    stage: s.stage,
    stageName: STAGE_NAMES[s.stage] ?? '',
    growthPoints: t.growthPoints,
    nextStageAt: gameConfig.stageThresholds[s.stage + 1] ?? null,
    stageStartAt: gameConfig.stageThresholds[s.stage] ?? 0,
    water: s.health,
    thirsty: s.wilting,
    streak: s.streak,
    bestStreak: t.bestStreak,
    canWater: s.canWater,
    nextWaterAt: s.nextWaterAt?.toISOString() ?? null,
    plantedAt: t.plantedAt.toISOString(),
    incomePerHour: incomePerHourNow(record(t), now, gameConfig),
    canFertilize: fertilizeAt === null,
    nextFertilizeAt: fertilizeAt?.toISOString() ?? null,
    brokenStreak: brokenStreak(record(t), now),
    serverTime: now.toISOString(),
  };
}

export function listTrees(userId: number): Promise<Tree[]> {
  return prisma.tree.findMany({ where: { userId }, orderBy: { slotIndex: 'asc' } });
}

export async function getTree(userId: number, id: number): Promise<Tree> {
  const tree = Number.isInteger(id) ? await prisma.tree.findFirst({ where: { id, userId } }) : null;
  if (!tree) throw new HttpError(404, 'not_found');
  return tree;
}

export function validatePlant(body: unknown): PlantRequest {
  const b = (body ?? {}) as Record<string, unknown>;
  const name = typeof b.name === 'string' ? b.name.trim().replace(/\s+/g, ' ') : '';
  const len = [...name].length; // считаем символы, а не UTF-16 единицы (эмодзи)
  if (!isSpeciesId(b.species)) throw new HttpError(400, 'invalid', 'Неизвестный вид дерева');
  if (len < gameConfig.nameMinLength || len > gameConfig.nameMaxLength) {
    throw new HttpError(400, 'invalid', `Имя: от ${gameConfig.nameMinLength} до ${gameConfig.nameMaxLength} символов`);
  }
  const slot = b.slotIndex;
  if (typeof slot !== 'number' || !Number.isInteger(slot) || slot < 0 || slot >= gameConfig.maxSlots) {
    throw new HttpError(400, 'invalid', 'Неверный участок');
  }
  return { species: b.species, name, slotIndex: slot };
}

/** Цены семян (в монетах) для пользователя с treesCount деревьями */
export function seedPricesFor(treesCount: number): Record<RegularSpeciesId, number> {
  return Object.fromEntries(REGULAR_SPECIES_IDS.map((id) => [id, seedPrice(id, treesCount, gameConfig)])) as Record<RegularSpeciesId, number>;
}

/** Цены редких видов в кристаллах */
export function premiumSeedPricesFor(): Record<PremiumSpeciesId, number> {
  return Object.fromEntries(PREMIUM_SPECIES_IDS.map((id) => [id, premiumSeedPrice(id, gameConfig)])) as Record<PremiumSpeciesId, number>;
}

/**
 * Можно ли сажать редкие виды. Премиум-валюта — заглушка (premium.ts): пока сажать можно только
 * в бете с DEV_TOOLS=true, и бесплатно. Когда появятся кристаллы — здесь проверка баланса не нужна,
 * её делает plantTree.
 */
export function premiumAvailable(): boolean {
  return env.devTools;
}

/** Сажает дерево, списывая цену семечка. Всё в одной транзакции. */
export async function plantTree(userId: number, req: PlantRequest): Promise<Tree> {
  try {
    return await prisma.$transaction(async (tx) => {
      if (await tx.tree.findFirst({ where: { userId, slotIndex: req.slotIndex } })) {
        throw new HttpError(409, 'slot_taken', 'Участок уже занят');
      }
      if (isPremiumSpecies(req.species)) {
        // TODO(этап 6): когда появятся кристаллы (PREMIUM_ENABLED) — списывать premiumSeedPrice здесь
        if (!premiumAvailable()) {
          throw new HttpError(403, 'premium_locked', 'Редкие деревья скоро можно будет посадить за кристаллы 💎');
        }
        // бета: бесплатно, чтобы проверить рисунки и доход
        return tx.tree.create({ data: { userId, species: req.species, name: req.name, slotIndex: req.slotIndex } });
      }
      const count = await tx.tree.count({ where: { userId } });
      const price = seedPrice(req.species, count, gameConfig);
      if (price > 0) {
        const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
        if (user.coins < price) {
          throw new HttpError(402, 'not_enough_coins', `Не хватает ${price - user.coins} монет`);
        }
      }
      const tree = await tx.tree.create({ data: { userId, species: req.species, name: req.name, slotIndex: req.slotIndex } });
      if (price > 0) await creditCoins(userId, -price, 'seed_purchase', tree.id, tx);
      return tree;
    }, TX_OPTIONS);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      throw new HttpError(409, 'slot_taken', 'Участок уже занят');
    }
    throw e;
  }
}

export async function waterTree(userId: number, id: number, now: Date): Promise<WaterResultDto> {
  // Сначала начисляем доход по старому окну полива — полив его сдвигает
  await settleIncome(userId, now);
  const tree = await getTree(userId, id);
  const before = computeTreeState(record(tree), now, gameConfig).stage;
  let next;
  try {
    next = applyWatering(record(tree), now, gameConfig);
  } catch (e) {
    if (e instanceof CooldownError) {
      throw new HttpError(429, 'cooldown', undefined, { nextWaterAt: e.nextWaterAt.toISOString() });
    }
    throw e;
  }
  // Серия сгорела, а щит есть — тратим его и продолжаем серию
  const shieldUsed = brokenStreak(record(tree), now) > 0 && (await takeItem(userId, 'shield'));
  if (shieldUsed) next = applyWatering(record(tree), now, gameConfig, { shield: true });
  const after = computeTreeState(next, now, gameConfig);
  // Оптимистичная блокировка: если параллельный запрос уже полил — count = 0
  const res = await prisma.tree.updateMany({
    where: { id: tree.id, lastWateredAt: tree.lastWateredAt },
    data: {
      growthPoints: next.growthPoints,
      lastWateredAt: next.lastWateredAt,
      streak: next.streak,
      bestStreak: next.bestStreak,
      lastStreakDate: next.lastStreakDate,
      stage: after.stage,
      water: after.health,
      lastReminderAt: null,
    },
  });
  const fresh = await prisma.tree.findUniqueOrThrow({ where: { id: tree.id } });
  if (res.count === 0) {
    if (shieldUsed) await returnItem(userId, 'shield');
    const s = computeTreeState(record(fresh), now, gameConfig);
    throw new HttpError(429, 'cooldown', undefined, { nextWaterAt: s.nextWaterAt?.toISOString() });
  }
  await bumpQuest(userId, 'questWater', now);
  return { ...toDto(fresh, now), stageUp: after.stage > before, shieldUsed };
}

export async function fertilizeTree(userId: number, id: number, now: Date): Promise<WaterResultDto> {
  // Стадия (а значит доход) сейчас изменится — сначала начисляем доход по старой ставке
  await settleIncome(userId, now);
  const tree = await getTree(userId, id);
  const before = computeTreeState(record(tree), now, gameConfig).stage;
  let next;
  try {
    next = applyFertilizer(record(tree), now, gameConfig);
  } catch (e) {
    if (e instanceof FertilizeCooldownError) {
      throw new HttpError(429, 'cooldown', 'Это дерево уже удобряли сегодня', { nextAt: e.nextAt.toISOString() });
    }
    throw e;
  }
  if (!(await takeItem(userId, 'fertilizer'))) throw new HttpError(400, 'no_item', 'Нет удобрения — купите в магазине');
  const stage = computeTreeState(next, now, gameConfig).stage;
  const res = await prisma.tree.updateMany({
    where: { id: tree.id, lastFertilizedAt: tree.lastFertilizedAt },
    data: { growthPoints: next.growthPoints, lastFertilizedAt: now, stage },
  });
  if (res.count === 0) {
    await returnItem(userId, 'fertilizer');
    throw new HttpError(429, 'cooldown', 'Это дерево уже удобряли сегодня');
  }
  await bumpQuest(userId, 'questFertilize', now);
  const fresh = await prisma.tree.findUniqueOrThrow({ where: { id: tree.id } });
  return { ...toDto(fresh, now), stageUp: stage > before, shieldUsed: false };
}
