/**
 * Экономика — ЕДИНСТВЕННОЕ место с формулами монет (цены семян, доход деревьев с множителем вида).
 * Чистые функции: их используют сервер (apps/server/src/economy) и мок фронта.
 */
import { DEFAULT_CONFIG, type GameConfig } from './config';
import { isSpeciesId, type PremiumSpeciesId, type RegularSpeciesId } from './species';
import { healthAt, stageFor, utcDay, type TreeRecord } from './tree';

const HOUR = 3_600_000;

/** Сколько монет стоит посадить обычный вид, если в парке уже `treesCount` деревьев */
export function seedPrice(species: RegularSpeciesId, treesCount: number, cfg: GameConfig = DEFAULT_CONFIG): number {
  if (cfg.firstTreeFree && treesCount === 0) return 0;
  return cfg.seedPrices[species];
}

/** Цена редкого вида в кристаллах (первое дерево бесплатно только среди обычных) */
export function premiumSeedPrice(species: PremiumSpeciesId, cfg: GameConfig = DEFAULT_CONFIG): number {
  return cfg.premiumSeedPrices[species];
}

/** Во сколько раз вид приносит больше базового дохода стадии */
export function incomeMultiplier(species: string | undefined, cfg: GameConfig = DEFAULT_CONFIG): number {
  return isSpeciesId(species) ? cfg.speciesIncome[species] : 1;
}

/** Базовый доход стадии × множитель вида, монет в час */
function rateFor(tree: TreeRecord, cfg: GameConfig): number {
  return (cfg.incomePerHour[stageFor(tree.growthPoints, cfg)] ?? 0) * incomeMultiplier(tree.species, cfg);
}

/** Сколько часов после полива дерево ещё не «хочет пить» (здоровье ≥ порога) — в это время оно приносит монеты */
export function earningWindowHours(cfg: GameConfig = DEFAULT_CONFIG): number {
  const drop = (100 - cfg.wiltingThreshold) / 100;
  return cfg.healthyHours + (cfg.deadHours - cfg.healthyHours) * drop;
}

/** Текущий доход дерева, монет в час (0, если хочет пить) */
export function incomePerHourNow(tree: TreeRecord, now: Date, cfg: GameConfig = DEFAULT_CONFIG): number {
  if (healthAt(tree, now, cfg) < cfg.wiltingThreshold) return 0;
  return rateFor(tree, cfg);
}

/**
 * Сколько монет (дробно) дерево заработало на отрезке [from, to].
 * Доход идёт только пока дерево напоено: от полива (или посадки) до earningWindowHours после него.
 */
export function incomeBetween(tree: TreeRecord, from: Date, to: Date, cfg: GameConfig = DEFAULT_CONFIG): number {
  const base = (tree.lastWateredAt ?? tree.createdAt).getTime();
  const end = base + earningWindowHours(cfg) * HOUR;
  const start = Math.max(from.getTime(), base);
  const stop = Math.min(to.getTime(), end);
  if (stop <= start) return 0;
  const rate = rateFor(tree, cfg);
  return (rate * (stop - start)) / HOUR;
}

// ---------- Ежедневный подарок ----------

export interface DailyState {
  /** Подарок можно забрать сейчас */
  available: boolean;
  /** День серии (1..dailyRewards.length): сегодняшний — если уже забран, иначе тот, что заберётся */
  day: number;
  /** Длина серии с учётом сегодняшнего подарка */
  streak: number;
  /** Сколько монет даёт подарок этого дня */
  reward: number;
}

/** Состояние подарка по дате последнего получения (YYYY-MM-DD, UTC) и длине серии */
export function dailyState(lastDailyDate: string | null, dailyStreak: number, now: Date, cfg: GameConfig = DEFAULT_CONFIG): DailyState {
  const today = utcDay(now);
  const yesterday = utcDay(new Date(now.getTime() - 24 * HOUR));
  const claimed = lastDailyDate === today;
  const streak = claimed ? Math.max(1, dailyStreak) : lastDailyDate === yesterday ? dailyStreak + 1 : 1;
  const day = ((streak - 1) % cfg.dailyRewards.length) + 1;
  return { available: !claimed, day, streak, reward: cfg.dailyRewards[day - 1] ?? 0 };
}
