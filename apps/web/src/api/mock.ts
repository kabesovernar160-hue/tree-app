/**
 * Мок API для разработки фронта без бэкенда: VITE_MOCK=1 npm run dev:web
 * Состояние в памяти (сбрасывается при перезагрузке). Логика — та же, что на сервере (@tree/shared).
 * Кулдаун укорочен до 30 секунд, чтобы было удобно проверять таймер.
 */
import {
  applyFertilizer,
  applyWatering,
  brokenStreak,
  computeTreeState,
  CONSUMABLE_IDS,
  CooldownError,
  dailyState,
  DEFAULT_CONFIG,
  fertilizeAvailableAt,
  FertilizeCooldownError,
  isQuestId,
  isShopItemId,
  questsFor,
  type ConsumableId,
  type DecorId,
  type MeDto,
  type QuestCounters,
  incomeBetween,
  incomePerHourNow,
  isSpeciesId,
  isPremiumSpecies,
  PREMIUM_SPECIES_IDS,
  premiumSeedPrice,
  REGULAR_SPECIES_IDS,
  seedPrice,
  STAGE_NAMES,
  utcDay,
  type ApiErrorCode,
  type GameConfig,
  type ParkDto,
  type SpeciesId,
  type TreeDto,
  type TreeRecord,
} from '@tree/shared';
import { ApiRequestError, type Api } from './client';

/** Мок ведёт себя как сервер в бете (DEV_TOOLS): редкие виды можно сажать. ?premium=locked — как в проде */
const premiumAvailable = new URLSearchParams(location.search).get('premium') !== 'locked';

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
let coins = 240;
let inventory: Record<ConsumableId, number> = { fertilizer: 2, shield: 1 };
let decor: DecorId[] = ['flowers', 'lantern'];
let lastDailyDate: string | null = null;
let dailyStreak = 0;
let quest: QuestCounters = { questDate: null, questWater: 0, questFertilize: 0, questClaimed: [] };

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
    plantedAt: t.createdAt.toISOString(), incomePerHour: incomePerHourNow(t, at, cfg),
    canFertilize: !fertilizeAvailableAt(t, at, cfg), nextFertilizeAt: fertilizeAvailableAt(t, at, cfg)?.toISOString() ?? null,
    brokenStreak: brokenStreak(t, at), serverTime: at.toISOString(),
  };
}

function buildMe(at: Date): MeDto {
  settle(at);
  return {
    firstName: 'Аня', photoUrl: null, coins, treesPlanted: trees.length,
    bestStreak: Math.max(0, ...trees.map((t) => t.bestStreak)), devTools: true,
    inventory: { ...inventory }, decor: [...decor], shopPrices: { ...cfg.shopPrices },
    daily: { ...dailyState(lastDailyDate, dailyStreak, at, cfg), rewards: [...cfg.dailyRewards] },
    quests: questsFor(quest, trees.map((t) => toDto(t, at)), at, cfg),
    serverTime: at.toISOString(),
  };
}

function bumpQuest(counter: 'questWater' | 'questFertilize', at: Date) {
  if (quest.questDate !== utcDay(at)) quest = { questDate: utcDay(at), questWater: 0, questFertilize: 0, questClaimed: [] };
  quest = { ...quest, [counter]: quest[counter] + 1 };
}

const delay = <T>(v: () => T) =>
  new Promise<T>((resolve, reject) => setTimeout(() => { try { resolve(v()); } catch (e) { reject(e); } }, 350));

const fail = (status: number, error: ApiErrorCode, extra: Record<string, unknown> = {}): never => {
  throw new ApiRequestError(status, { error, ...extra });
};

const find = (id: number) => trees.find((t) => t.id === id) ?? fail(404, 'not_found');
const shift = (d: Date | null, ms: number) => (d ? new Date(d.getTime() - ms) : null);

export const mockApi: Api = {
  me: () => delay(() => buildMe(now())),
  park: () => delay(() => {
    const at = now();
    settle(at);
    return {
      maxSlots: cfg.maxSlots,
      trees: trees.map((t) => toDto(t, at)),
      seedPrices: Object.fromEntries(REGULAR_SPECIES_IDS.map((id) => [id, seedPrice(id, trees.length, cfg)])) as ParkDto['seedPrices'],
      premiumSeedPrices: Object.fromEntries(PREMIUM_SPECIES_IDS.map((id) => [id, premiumSeedPrice(id, cfg)])) as ParkDto['premiumSeedPrices'],
      premiumAvailable,
      serverTime: at.toISOString(),
    };
  }),
  tree: (id) => delay(() => toDto(find(id), now())),
  plant: (req) => delay(() => {
    const name = req.name.trim();
    if (!isSpeciesId(req.species) || name.length < cfg.nameMinLength || name.length > cfg.nameMaxLength
      || !Number.isInteger(req.slotIndex) || req.slotIndex < 0 || req.slotIndex >= cfg.maxSlots) fail(400, 'invalid');
    if (trees.some((t) => t.slotIndex === req.slotIndex)) fail(409, 'slot_taken', { message: 'Участок уже занят' });
    // редкие виды: как на сервере — в бете (мок всегда «бета») бесплатно, иначе 403
    if (isPremiumSpecies(req.species) && !premiumAvailable) {
      fail(403, 'premium_locked', { message: 'Редкие деревья скоро можно будет посадить за кристаллы 💎' });
    }
    const price = isPremiumSpecies(req.species) ? 0 : seedPrice(req.species, trees.length, cfg);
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
    let shieldUsed = false;
    try {
      shieldUsed = brokenStreak(t, at) > 0 && inventory.shield > 0;
      Object.assign(t, applyWatering(t, at, cfg, { shield: shieldUsed }));
    } catch (e) {
      if (e instanceof CooldownError) fail(429, 'cooldown', { nextWaterAt: e.nextWaterAt.toISOString() });
      throw e;
    }
    if (shieldUsed) inventory.shield--;
    bumpQuest('questWater', at);
    const dto = toDto(t, at);
    return { ...dto, stageUp: dto.stage > before, shieldUsed };
  }),
  fertilize: (id) => delay(() => {
    const t = find(id);
    const at = now();
    settle(at);
    const before = computeTreeState(t, at, cfg).stage;
    try {
      const next = applyFertilizer(t, at, cfg);
      if (inventory.fertilizer <= 0) fail(400, 'no_item', { message: 'Нет удобрения — купите в магазине' });
      Object.assign(t, next);
    } catch (e) {
      if (e instanceof FertilizeCooldownError) fail(429, 'cooldown', { message: 'Это дерево уже удобряли сегодня', nextAt: e.nextAt.toISOString() });
      throw e;
    }
    inventory.fertilizer--;
    bumpQuest('questFertilize', at);
    const dto = toDto(t, at);
    return { ...dto, stageUp: dto.stage > before, shieldUsed: false };
  }),
  buy: (item) => delay(() => {
    if (!isShopItemId(item)) fail(400, 'invalid');
    const at = now();
    settle(at);
    const price = cfg.shopPrices[item];
    const consumable = (CONSUMABLE_IDS as readonly string[]).includes(item);
    if (!consumable && decor.includes(item as DecorId)) fail(409, 'already_owned', { message: 'Уже куплено' });
    if (coins < price) fail(402, 'not_enough_coins', { message: `Не хватает ${price - coins} монет` });
    coins -= price;
    if (consumable) inventory[item as ConsumableId]++;
    else decor = [...decor, item as DecorId];
    return { reward: 0, me: buildMe(at) };
  }),
  claimDaily: () => delay(() => {
    const at = now();
    const st = dailyState(lastDailyDate, dailyStreak, at, cfg);
    if (!st.available) fail(409, 'already_claimed', { message: 'Подарок уже получен сегодня' });
    lastDailyDate = utcDay(at);
    dailyStreak = st.streak;
    coins += st.reward;
    return { reward: st.reward, me: buildMe(at) };
  }),
  claimQuest: (id) => delay(() => {
    if (!isQuestId(id)) fail(404, 'not_found');
    const at = now();
    if (quest.questDate !== utcDay(at)) quest = { questDate: utcDay(at), questWater: 0, questFertilize: 0, questClaimed: [] };
    const q = questsFor(quest, trees.map((t) => toDto(t, at)), at, cfg).find((x) => x.id === id)!;
    if (q.claimed) fail(409, 'already_claimed', { message: 'Награда уже получена' });
    if (!q.done) fail(400, 'not_done', { message: 'Задание ещё не выполнено' });
    quest = { ...quest, questClaimed: [...quest.questClaimed, id] };
    coins += q.reward;
    return { reward: q.reward, me: buildMe(at) };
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
      case 'reset':
        trees = []; coins = 0; inventory = { fertilizer: 0, shield: 0 }; decor = []; lastDailyDate = null; dailyStreak = 0;
        quest = { questDate: null, questWater: 0, questFertilize: 0, questClaimed: [] };
        break;
      case 'items': inventory.fertilizer += 5; inventory.shield += 2; break;
      case 'newday':
        if (lastDailyDate) lastDailyDate = utcDay(new Date(at.getTime() - 24 * H));
        quest = { questDate: null, questWater: 0, questFertilize: 0, questClaimed: [] };
        for (const t of trees) t.lastFertilizedAt = null;
        break;
    }
    return { ok: true as const };
  }),
};
