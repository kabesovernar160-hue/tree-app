/**
 * Задания дня: прогресс считается по счётчикам пользователя за текущий UTC-день.
 * Награды — config.ts → questRewards.
 */
import { DEFAULT_CONFIG, type GameConfig } from './config';
import { QUEST_IDS, type QuestId } from './shop';
import { utcDay } from './tree';

export interface QuestCounters {
  /** День (YYYY-MM-DD, UTC), к которому относятся счётчики; другой день — всё с нуля */
  questDate: string | null;
  questWater: number;
  questFertilize: number;
  questClaimed: readonly string[];
}

export interface QuestView {
  id: QuestId;
  title: string;
  progress: number;
  target: number;
  reward: number;
  done: boolean;
  claimed: boolean;
}

function times(n: number): string {
  const m10 = n % 10;
  const m100 = n % 100;
  return m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'раза' : 'раз';
}

/** Счётчики, приведённые к сегодняшнему дню */
export function questCountersFor(c: QuestCounters, now: Date): QuestCounters {
  if (c.questDate === utcDay(now)) return c;
  return { questDate: utcDay(now), questWater: 0, questFertilize: 0, questClaimed: [] };
}

/** Задания дня с прогрессом. trees — деревья парка (нужно, хочет ли каждое пить) */
export function questsFor(
  counters: QuestCounters,
  trees: readonly { thirsty: boolean }[],
  now: Date,
  cfg: GameConfig = DEFAULT_CONFIG,
): QuestView[] {
  const c = questCountersFor(counters, now);
  const happy = trees.filter((t) => !t.thirsty).length;
  const raw: Record<QuestId, { title: string; progress: number; target: number; done?: boolean }> = {
    water: { title: `Полей деревья ${cfg.questWaterTarget} ${times(cfg.questWaterTarget)}`, progress: c.questWater, target: cfg.questWaterTarget },
    fertilize: { title: 'Подкорми дерево удобрением', progress: c.questFertilize, target: 1 },
    happy: { title: 'Все деревья напоены', progress: happy, target: Math.max(1, trees.length), done: trees.length > 0 && happy === trees.length },
  };
  return QUEST_IDS.map((id) => {
    const q = raw[id];
    return {
      id,
      title: q.title,
      progress: Math.min(q.progress, q.target),
      target: q.target,
      reward: cfg.questRewards[id],
      done: q.done ?? q.progress >= q.target,
      claimed: c.questClaimed.includes(id),
    };
  });
}
