/**
 * Контракт API между сервером (часть A) и Mini App (часть B).
 * Менять только по договорённости — см. docs/STAGE2_PLAN.md, раздел 5.
 * Все даты — ISO-строки. Все значения считает сервер.
 */
import type { DailyState } from './economy';
import type { QuestView } from './quests';
import type { ConsumableId, DecorId, ShopItemId } from './shop';
import type { PremiumSpeciesId, RegularSpeciesId, SpeciesId } from './species';

export interface TreeDto {
  id: number;
  species: SpeciesId;
  name: string;
  slotIndex: number;
  /** 0..MAX_STAGE (7), названия — STAGE_NAMES в config.ts */
  stage: number;
  stageName: string;
  growthPoints: number;
  /** Сколько growthPoints нужно для следующей стадии; null — максимальная стадия */
  nextStageAt: number | null;
  /** Порог текущей стадии — для прогресс-бара: (growthPoints - stageStartAt) / (nextStageAt - stageStartAt) */
  stageStartAt: number;
  /** Уровень воды 0..100 */
  water: number;
  /** Дерево хочет пить (вянет) */
  thirsty: boolean;
  streak: number;
  bestStreak: number;
  canWater: boolean;
  /** Когда снова можно поливать; null — можно сейчас */
  nextWaterAt: string | null;
  plantedAt: string;
  /** Сколько монет в час дерево приносит сейчас (0 — хочет пить или семечко) */
  incomePerHour: number;
  /** Можно удобрить сейчас (если есть удобрение) */
  canFertilize: boolean;
  /** Когда снова можно удобрить; null — можно сейчас */
  nextFertilizeAt: string | null;
  /** Сгоревшая серия, которую спасёт щит при следующем поливе (0 — нечего спасать) */
  brokenStreak: number;
  /** Серверное время ответа — таймеры считать относительно него */
  serverTime: string;
}

export interface WaterResultDto extends TreeDto {
  /** Полив/удобрение перевели дерево на новую стадию — проиграть анимацию роста */
  stageUp: boolean;
  /** При поливе потрачен щит: серия спасена */
  shieldUsed: boolean;
}

export interface ParkDto {
  maxSlots: number;
  /** Только посаженные деревья; пустые слоты — индексы 0..maxSlots-1, которых нет в trees */
  trees: TreeDto[];
  /** Сколько монет сейчас стоит посадить каждый обычный вид (0 — бесплатно, например первое дерево) */
  seedPrices: Record<RegularSpeciesId, number>;
  /** Цены редких видов в кристаллах (премиум-валюта — заглушка, см. premium.ts) */
  premiumSeedPrices: Record<PremiumSpeciesId, number>;
  /** Можно ли сейчас сажать редкие виды. false — «Скоро»; true только в бете (DEV_TOOLS), бесплатно */
  premiumAvailable: boolean;
  serverTime: string;
}

export interface MeDto {
  firstName: string;
  photoUrl: string | null;
  coins: number;
  treesPlanted: number;
  bestStreak: number;
  /** Сервер разрешает панель разработчика (бета) */
  devTools: boolean;
  /** Расходники в инвентаре */
  inventory: Record<ConsumableId, number>;
  /** Купленный декор — стоит в парке */
  decor: DecorId[];
  /** Цены магазина (каталог — SHOP_ITEMS в shop.ts) */
  shopPrices: Record<ShopItemId, number>;
  /** Ежедневный подарок; rewards — награды по дням серии */
  daily: DailyState & { rewards: number[] };
  /** Задания дня */
  quests: QuestView[];
  serverTime: string;
}

export interface BuyRequest {
  item: ShopItemId;
}

/** Ответ на покупку, подарок, награду за задание: сколько начислено и свежий профиль */
export interface RewardResultDto {
  /** Монет начислено (0 при покупке) */
  reward: number;
  me: MeDto;
}

export interface PlantRequest {
  species: SpeciesId;
  name: string;
  slotIndex: number;
}

export type ApiErrorCode =
  | 'unauthorized' | 'forbidden' | 'invalid' | 'slot_taken' | 'not_found' | 'cooldown' | 'not_enough_coins'
  | 'already_claimed' | 'not_done' | 'no_item' | 'already_owned' | 'premium_locked' | 'internal';

export interface ApiError {
  error: ApiErrorCode;
  message?: string;
  /** Для cooldown полива */
  nextWaterAt?: string;
  /** Для cooldown удобрения */
  nextAt?: string;
}

/** Панель разработчика (бета): POST /api/dev/* — работает только при DEV_TOOLS=true на сервере */
export type DevAction =
  | { action: 'coins'; amount: number }
  | { action: 'skip'; hours: number }
  | { action: 'ready'; treeId: number }
  | { action: 'grow'; treeId: number }
  | { action: 'thirsty'; treeId: number }
  | { action: 'reset' }
  /** +5 удобрений, +2 щита */
  | { action: 'items' }
  /** «Новый день»: подарок и задания доступны снова, удобрять можно */
  | { action: 'newday' };
