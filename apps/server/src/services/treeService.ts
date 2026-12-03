import type { Tree } from '@prisma/client';
import { applyWatering, computeTreeState, STAGE_NAMES, type TreeRecord } from '@tree/shared';

/** Временный тип этапа 1 — удаляется в feat/s2-backend */
interface TreeDto {
  stage: number; stageName: string; growthPoints: number; nextStageAt: number | null; health: number;
  wilting: boolean; streak: number; canWater: boolean; nextWaterAt: string | null; serverTime: string; cooldownHours: number;
}
import { gameConfig } from '../config';
import { prisma } from '../db';
import type { TelegramUser } from '../auth/initData';

export async function getOrCreateTree(tgUser: TelegramUser): Promise<Tree> {
  const user = await prisma.user.upsert({
    where: { telegramId: BigInt(tgUser.id) },
    update: { firstName: tgUser.first_name ?? null },
    create: { telegramId: BigInt(tgUser.id), firstName: tgUser.first_name ?? null, tree: { create: {} } },
    include: { tree: true },
  });
  return user.tree ?? prisma.tree.create({ data: { userId: user.id } });
}

export async function waterTree(tree: Tree, now: Date): Promise<Tree> {
  const next = applyWatering({ ...tree, bestStreak: 0 }, now, gameConfig); // бросает CooldownError
  // Оптимистичная блокировка: обновляем, только если lastWateredAt не изменился (защита от двойного клика)
  const res = await prisma.tree.updateMany({
    where: { id: tree.id, lastWateredAt: tree.lastWateredAt },
    data: {
      growthPoints: next.growthPoints,
      lastWateredAt: next.lastWateredAt,
      streak: next.streak,
      lastStreakDate: next.lastStreakDate,
      lastReminderAt: null,
    },
  });
  const fresh = await prisma.tree.findUniqueOrThrow({ where: { id: tree.id } });
  if (res.count === 0) applyWatering({ ...fresh, bestStreak: 0 }, now, gameConfig); // параллельный запрос уже полил → CooldownError
  return fresh;
}

export function toDto(tree: TreeRecord, now: Date): TreeDto {
  const s = computeTreeState(tree, now, gameConfig);
  const nextStage = gameConfig.stageThresholds[s.stage + 1];
  return {
    stage: s.stage,
    stageName: STAGE_NAMES[s.stage] ?? '',
    growthPoints: s.growthPoints,
    nextStageAt: nextStage ?? null,
    health: s.health,
    wilting: s.wilting,
    streak: s.streak,
    canWater: s.canWater,
    nextWaterAt: s.nextWaterAt?.toISOString() ?? null,
    serverTime: now.toISOString(),
    cooldownHours: gameConfig.waterCooldownHours,
  };
}
