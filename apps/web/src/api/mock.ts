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
  isSpeciesId,
  STAGE_NAMES,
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
}

let nextId = 1;
const now = () => new Date();
const trees: MockTree[] = [];
let coins = 120;

function seed(species: SpeciesId, name: string, slotIndex: number, points: number, hoursAgo: number, streak: number) {
  const t = new Date(Date.now() - hoursAgo * H);
  trees.push({
    id: nextId++, species, name, slotIndex, growthPoints: points, lastWateredAt: t,
    streak, bestStreak: streak, lastStreakDate: t.toISOString().slice(0, 10),
    createdAt: new Date(Date.now() - 20 * 24 * H),
  });
}
seed('oak', 'Дубок', 0, 31, 2, 12);
seed('sakura', 'Айя', 1, 8, 60, 3); // хочет пить
seed('apple', 'Антоновка', 3, 2, 0.001, 1); // только что полита — идёт таймер

function toDto(t: MockTree, at: Date): TreeDto {
  const s = computeTreeState(t, at, cfg);
  return {
    id: t.id, species: t.species, name: t.name, slotIndex: t.slotIndex,
    stage: s.stage, stageName: STAGE_NAMES[s.stage], growthPoints: t.growthPoints,
    nextStageAt: cfg.stageThresholds[s.stage + 1] ?? null, stageStartAt: cfg.stageThresholds[s.stage],
    water: s.health, thirsty: s.wilting, streak: s.streak, bestStreak: t.bestStreak,
    canWater: s.canWater, nextWaterAt: s.nextWaterAt?.toISOString() ?? null,
    plantedAt: t.createdAt.toISOString(), serverTime: at.toISOString(),
  };
}

const delay = <T>(v: () => T) =>
  new Promise<T>((resolve, reject) => setTimeout(() => { try { resolve(v()); } catch (e) { reject(e); } }, 350));

const fail = (status: number, error: 'invalid' | 'slot_taken' | 'not_found' | 'cooldown', extra = {}) => {
  throw new ApiRequestError(status, { error, ...extra });
};

const find = (id: number) => trees.find((t) => t.id === id) ?? fail(404, 'not_found');

export const mockApi: Api = {
  me: () => delay(() => ({
    firstName: 'Аня', photoUrl: null, coins, treesPlanted: trees.length,
    bestStreak: Math.max(0, ...trees.map((t) => t.bestStreak)),
  })),
  park: () => delay(() => ({ maxSlots: cfg.maxSlots, trees: trees.map((t) => toDto(t, now())), serverTime: now().toISOString() })),
  tree: (id) => delay(() => toDto(find(id), now())),
  plant: (req) => delay(() => {
    const name = req.name.trim();
    if (!isSpeciesId(req.species) || name.length < cfg.nameMinLength || name.length > cfg.nameMaxLength
      || !Number.isInteger(req.slotIndex) || req.slotIndex < 0 || req.slotIndex >= cfg.maxSlots) fail(400, 'invalid');
    if (trees.some((t) => t.slotIndex === req.slotIndex)) fail(409, 'slot_taken');
    const t: MockTree = {
      id: nextId++, species: req.species, name, slotIndex: req.slotIndex, growthPoints: 0,
      lastWateredAt: null, streak: 0, bestStreak: 0, lastStreakDate: null, createdAt: now(),
    };
    trees.push(t);
    return toDto(t, now());
  }),
  water: (id) => delay(() => {
    const t = find(id);
    const at = now();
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
};
