import { Prisma, type Tree } from '@prisma/client';
import {
  applyWatering,
  computeTreeState,
  CooldownError,
  isSpeciesId,
  STAGE_NAMES,
  type PlantRequest,
  type TreeDto,
  type WaterResultDto,
} from '@tree/shared';
import { gameConfig } from '../config';
import { prisma } from '../db';
import { HttpError } from '../errors';

/** Prisma Tree → TreeRecord для чистой логики */
const record = (t: Tree) => ({ ...t, createdAt: t.plantedAt });

export function toDto(t: Tree, now: Date): TreeDto {
  const s = computeTreeState(record(t), now, gameConfig);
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

export async function plantTree(userId: number, req: PlantRequest): Promise<Tree> {
  try {
    return await prisma.tree.create({ data: { userId, species: req.species, name: req.name, slotIndex: req.slotIndex } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      throw new HttpError(409, 'slot_taken', 'Участок уже занят');
    }
    throw e;
  }
}

export async function waterTree(userId: number, id: number, now: Date): Promise<WaterResultDto> {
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
    const s = computeTreeState(record(fresh), now, gameConfig);
    throw new HttpError(429, 'cooldown', undefined, { nextWaterAt: s.nextWaterAt?.toISOString() });
  }
  return { ...toDto(fresh, now), stageUp: after.stage > before };
}
