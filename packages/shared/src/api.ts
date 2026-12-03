/**
 * Контракт API между сервером (часть A) и Mini App (часть B).
 * Менять только по договорённости — см. docs/STAGE2_PLAN.md, раздел 5.
 * Все даты — ISO-строки. Все значения считает сервер.
 */
import type { SpeciesId } from './species';

export interface TreeDto {
  id: number;
  species: SpeciesId;
  name: string;
  slotIndex: number;
  /** 0..4: семечко, росток, саженец, молодое дерево, большое дерево */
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
  /** Серверное время ответа — таймеры считать относительно него */
  serverTime: string;
}

export interface WaterResultDto extends TreeDto {
  /** Полив перевёл дерево на новую стадию — проиграть анимацию роста */
  stageUp: boolean;
}

export interface ParkDto {
  maxSlots: number;
  /** Только посаженные деревья; пустые слоты — индексы 0..maxSlots-1, которых нет в trees */
  trees: TreeDto[];
  /** Сколько сейчас стоит посадить каждый вид (0 — бесплатно, например первое дерево) */
  seedPrices: Record<SpeciesId, number>;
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
}

export interface PlantRequest {
  species: SpeciesId;
  name: string;
  slotIndex: number;
}

export type ApiErrorCode =
  | 'unauthorized' | 'forbidden' | 'invalid' | 'slot_taken' | 'not_found' | 'cooldown' | 'not_enough_coins' | 'internal';

export interface ApiError {
  error: ApiErrorCode;
  message?: string;
  /** Для cooldown */
  nextWaterAt?: string;
}

/** Панель разработчика (бета): POST /api/dev/* — работает только при DEV_TOOLS=true на сервере */
export type DevAction =
  | { action: 'coins'; amount: number }
  | { action: 'skip'; hours: number }
  | { action: 'ready'; treeId: number }
  | { action: 'grow'; treeId: number }
  | { action: 'thirsty'; treeId: number }
  | { action: 'reset' };
