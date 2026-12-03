import { DEFAULT_CONFIG, type GameConfig } from './config';

const HOUR = 3_600_000;

export interface TreeRecord {
  growthPoints: number;
  lastWateredAt: Date | null;
  streak: number;
  bestStreak: number;
  /** Дата последнего полива в формате YYYY-MM-DD (UTC) */
  lastStreakDate: string | null;
  createdAt: Date;
}

export interface TreeState {
  stage: number;
  growthPoints: number;
  health: number;
  wilting: boolean;
  streak: number;
  canWater: boolean;
  nextWaterAt: Date | null;
}

export function stageFor(points: number, cfg: GameConfig = DEFAULT_CONFIG): number {
  let stage = 0;
  cfg.stageThresholds.forEach((min, i) => {
    if (points >= min) stage = i;
  });
  return stage;
}

export function healthAt(tree: TreeRecord, now: Date, cfg: GameConfig = DEFAULT_CONFIG): number {
  const since = tree.lastWateredAt ?? tree.createdAt;
  const hours = (now.getTime() - since.getTime()) / HOUR;
  if (hours <= cfg.healthyHours) return 100;
  if (hours >= cfg.deadHours) return 0;
  const frac = (hours - cfg.healthyHours) / (cfg.deadHours - cfg.healthyHours);
  return Math.round(100 * (1 - frac));
}

export function nextWaterAt(tree: TreeRecord, cfg: GameConfig = DEFAULT_CONFIG): Date | null {
  if (!tree.lastWateredAt) return null;
  return new Date(tree.lastWateredAt.getTime() + cfg.waterCooldownHours * HOUR);
}

export function utcDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Streak, который стоит показывать сейчас: если пропущен день — он уже сгорел */
export function currentStreak(tree: TreeRecord, now: Date): number {
  if (!tree.lastStreakDate) return 0;
  const today = utcDay(now);
  const yesterday = utcDay(new Date(now.getTime() - 24 * HOUR));
  return tree.lastStreakDate === today || tree.lastStreakDate === yesterday ? tree.streak : 0;
}

export function computeTreeState(tree: TreeRecord, now: Date, cfg: GameConfig = DEFAULT_CONFIG): TreeState {
  const health = healthAt(tree, now, cfg);
  const next = nextWaterAt(tree, cfg);
  const canWater = !next || now >= next;
  return {
    stage: stageFor(tree.growthPoints, cfg),
    growthPoints: tree.growthPoints,
    health,
    wilting: health < cfg.wiltingThreshold,
    streak: currentStreak(tree, now),
    canWater,
    nextWaterAt: canWater ? null : next,
  };
}

export class CooldownError extends Error {
  constructor(public readonly nextWaterAt: Date) {
    super('Too early to water');
  }
}

/** Возвращает обновлённую запись после полива или бросает CooldownError */
export function applyWatering(tree: TreeRecord, now: Date, cfg: GameConfig = DEFAULT_CONFIG): TreeRecord {
  const next = nextWaterAt(tree, cfg);
  if (next && now < next) throw new CooldownError(next);

  const today = utcDay(now);
  let streak: number;
  if (tree.lastStreakDate === today) streak = tree.streak;
  else streak = currentStreak(tree, now) + 1;

  return {
    ...tree,
    growthPoints: tree.growthPoints + 1,
    lastWateredAt: now,
    streak,
    bestStreak: Math.max(tree.bestStreak, streak),
    lastStreakDate: today,
  };
}
