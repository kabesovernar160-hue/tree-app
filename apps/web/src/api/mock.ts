/**
 * Мок API для разработки фронта без бэкенда: VITE_MOCK=1 npm run dev:web
 * Состояние в памяти (сбрасывается при перезагрузке). Логика — та же, что на сервере (@tree/shared).
 * Кулдаун укорочен до 30 секунд, чтобы было удобно проверять таймер.
 */
import {
  applyWatering,
  computeTreeState,
  CooldownError,
  DEFAULT_CONFIG,
  incomeBetween,
  incomePerHourNow,
  isSpeciesId,
  seedPrice,
  SPECIES_IDS,
  STAGE_NAMES,
  utcDay,
  type ApiErrorCode,
  type GameConfig,
  type SpeciesId,
  type TreeDto,
  type TreeRecord,
} from '@tree/shared';
import { ApiRequestError, type Api } from './client';

const cfg: GameConfig = { ...DEFAULT_CONFIG, waterCooldownHours: 30 / 3600 };
const H = 3_600_000;

interface MockTree extends TreeRecord {
  id: number;
  species: SpeciesId;
  name: string;
  slotIndex: number;
  incomeAt: Date;
  incomeCarry: number;
}

let nextId = 1;
const now = () => new Date();
let trees: MockTree[] = [];
let coins = 120;

function seed(species: SpeciesId, name: string, slotIndex: number, points: number, hoursAgo: number, streak: number) {
  const t = new Date(Date.now() - hoursAgo * H);
  trees.push({
    id: nextId++, species, name, slotIndex, growthPoints: points, lastWateredAt: t,
    streak, bestStreak: streak, lastStreakDate: utcDay(t),
    createdAt: new Date(Date.now() - 20 * 24 * H), incomeAt: now(), incomeCarry: 0,
  });
}
seed('oak', 'Дубок', 0, 31, 2, 12);
seed('sakura', 'Айя', 1, 8, 60, 3); // хочет пить
seed('apple', 'Антоновка', 3, 2, 0.001, 1); // только что полита — идёт таймер
seed('oak', 'Жёлудь', 2, 17, 5, 6); // второй дуб — видно, что деревья одного вида разные
seed('spruce', 'Ёлка', 4, 23, 10, 8);

function settle(at: Date) {
  for (const t of trees) {
    const raw = incomeBetween(t, t.incomeAt, at, cfg) + t.incomeCarry;
    const whole = Math.floor(raw);
    coins += whole;
    t.incomeCarry = raw - whole;
    t.incomeAt = at;
  }
}

function toDto(t: MockTree, at: Date): TreeDto {
  const s = computeTreeState(t, at, cfg);
  return {
    id: t.id, species: t.species, name: t.name, slotIndex: t.slotIndex,
    stage: s.stage, stageName: STAGE_NAMES[s.stage], growthPoints: t.growthPoints,
    nextStageAt: cfg.stageThresholds[s.stage + 1] ?? null, stageStartAt: cfg.stageThresholds[s.stage],
    water: s.health, thirsty: s.wilting, streak: s.streak, bestStreak: t.bestStreak,
    canWater: s.canWater, nextWaterAt: s.nextWaterAt?.toISOString() ?? null,
    plantedAt: t.createdAt.toISOString(), incomePerHour: incomePerHourNow(t, at, cfg), serverTime: at.toISOString(),
  };
}

const delay = <T>(v: () => T) =>
  new Promise<T>((resolve, reject) => setTimeout(() => { try { resolve(v()); } catch (e) { reject(e); } }, 350));

const fail = (status: number, error: ApiErrorCode, extra: Record<string, unknown> = {}): never => {
  throw new ApiRequestError(status, { error, ...extra });
};

const find = (id: number) => trees.find((t) => t.id === id) ?? fail(404, 'not_found');
const shift = (d: Date | null, ms: number) => (d ? new Date(d.getTime() - ms) : null);

export const mockApi: Api = {
  me: () => delay(() => {
    settle(now());
    return {
      firstName: 'Аня', photoUrl: null, coins, treesPlanted: trees.length,
      bestStreak: Math.max(0, ...trees.map((t) => t.bestStreak)), devTools: true,
    };
  }),
  park: () => delay(() => {
    const at = now();
    settle(at);
    return {
      maxSlots: cfg.maxSlots,
      trees: trees.map((t) => toDto(t, at)),
      seedPrices: Object.fromEntries(SPECIES_IDS.map((id) => [id, seedPrice(id, trees.length, cfg)])) as Record<SpeciesId, number>,
      serverTime: at.toISOString(),
    };
  }),
  tree: (id) => delay(() => toDto(find(id), now())),
  plant: (req) => delay(() => {
    const name = req.name.trim();
    if (!isSpeciesId(req.species) || name.length < cfg.nameMinLength || name.length > cfg.nameMaxLength
      || !Number.isInteger(req.slotIndex) || req.slotIndex < 0 || req.slotIndex >= cfg.maxSlots) fail(400, 'invalid');
    if (trees.some((t) => t.slotIndex === req.slotIndex)) fail(409, 'slot_taken', { message: 'Участок уже занят' });
    const price = seedPrice(req.species, trees.length, cfg);
    if (coins < price) fail(402, 'not_enough_coins', { message: `Не хватает ${price - coins} монет` });
    coins -= price;
    const t: MockTree = {
      id: nextId++, species: req.species, name, slotIndex: req.slotIndex, growthPoints: 0,
      lastWateredAt: null, streak: 0, bestStreak: 0, lastStreakDate: null, createdAt: now(), incomeAt: now(), incomeCarry: 0,
    };
    trees.push(t);
    return toDto(t, now());
  }),
  water: (id) => delay(() => {
    const t = find(id);
    const at = now();
    settle(at);
    const before = computeTreeState(t, at, cfg).stage;
    try {
      Object.assign(t, applyWatering(t, at, cfg));
    } catch (e) {
      if (e instanceof CooldownError) fail(429, 'cooldown', { nextWaterAt: e.nextWaterAt.toISOString() });
      throw e;
    }
    const dto = toDto(t, at);
    return { ...dto, stageUp: dto.stage > before };
  }),
  dev: (a) => delay(() => {
    const at = now();
    switch (a.action) {
      case 'coins': coins = Math.max(0, coins + a.amount); break;
      case 'skip': {
        settle(at);
        const ms = a.hours * H;
        for (const t of trees) {
          t.lastWateredAt = shift(t.lastWateredAt, ms);
          t.createdAt = shift(t.createdAt, ms)!;
          t.incomeAt = shift(t.incomeAt, ms)!;
          if (t.lastStreakDate && t.lastWateredAt) t.lastStreakDate = utcDay(t.lastWateredAt);
        }
        break;
      }
      case 'ready': { const t = find(a.treeId); if (t.lastWateredAt) t.lastWateredAt = new Date(at.getTime() - cfg.waterCooldownHours * H); break; }
      case 'grow': { const t = find(a.treeId); const n = cfg.stageThresholds.find((x) => x > t.growthPoints); if (n !== undefined) t.growthPoints = n; break; }
      case 'thirsty': { const t = find(a.treeId); settle(at); t.lastWateredAt = new Date(at.getTime() - 60 * H); break; }
      case 'reset': trees = []; coins = 0; break;
    }
    return { ok: true as const };
  }),
};
