import type { QuestId, ShopItemId } from './shop';
import type { PremiumSpeciesId, RegularSpeciesId, SpeciesId } from './species';

export interface GameConfig {
  /** Минимальный интервал между поливами, ч */
  waterCooldownHours: number;
  /** Сколько часов после полива здоровье остаётся 100% */
  healthyHours: number;
  /** Через сколько часов после полива здоровье падает до 0 */
  deadHours: number;
  /** Порог здоровья, ниже которого дерево «вянет» */
  wiltingThreshold: number;
  /** Минимум growthPoints для каждой стадии (индекс = стадия) */
  stageThresholds: readonly number[];
  /** Сколько участков в парке */
  maxSlots: number;
  /** Длина имени дерева */
  nameMinLength: number;
  nameMaxLength: number;
  /** Цена семечка по видам, монеты */
  seedPrices: Readonly<Record<RegularSpeciesId, number>>;
  /** Цена редких видов в кристаллах (премиум-валюта, пока заглушка — см. premium.ts) */
  premiumSeedPrices: Readonly<Record<PremiumSpeciesId, number>>;
  /** Множитель дохода по видам: редкие приносят больше */
  speciesIncome: Readonly<Record<SpeciesId, number>>;
  /** Первое дерево в парке — бесплатно */
  firstTreeFree: boolean;
  /** Доход дерева в час по стадиям (индекс = стадия). Пока дерево хочет пить — 0 */
  incomePerHour: readonly number[];
  /** Сколько очков роста даёт удобрение */
  fertilizerGrowth: number;
  /** Как часто можно удобрять одно дерево, ч */
  fertilizerCooldownHours: number;
  /** Цены в магазине, монеты (каталог — shop.ts) */
  shopPrices: Readonly<Record<ShopItemId, number>>;
  /** Ежедневный подарок по дням серии (после последнего дня — снова с первого) */
  dailyRewards: readonly number[];
  /** Задание дня «полить N раз» */
  questWaterTarget: number;
  /** Награды за задания дня */
  questRewards: Readonly<Record<QuestId, number>>;
}

export const STAGE_NAMES = [
  'Семечко',
  'Проросток',
  'Росток',
  'Саженец',
  'Молодое дерево',
  'Взрослое дерево',
  'Большое дерево',
  'Вековое дерево',
] as const;

/** Последняя стадия (индекс) */
export const MAX_STAGE = STAGE_NAMES.length - 1;

export const DEFAULT_CONFIG: GameConfig = {
  waterCooldownHours: 8,
  healthyHours: 24,
  deadHours: 72,
  wiltingThreshold: 50,
  stageThresholds: [0, 2, 4, 7, 11, 16, 22, 30],
  maxSlots: 6,
  nameMinLength: 1,
  nameMaxLength: 16,
  seedPrices: { oak: 40, apple: 60, spruce: 90, sakura: 120 },
  premiumSeedPrices: { maple: 30, wisteria: 50, moon: 90 },
  speciesIncome: { oak: 1, sakura: 1, spruce: 1, apple: 1, maple: 2, wisteria: 2, moon: 3 },
  firstTreeFree: true,
  incomePerHour: [0, 1, 1, 2, 3, 4, 5, 6],
  fertilizerGrowth: 1,
  fertilizerCooldownHours: 24,
  shopPrices: {
    fertilizer: 30,
    shield: 60,
    flowers: 25,
    mushrooms: 30,
    fence: 45,
    lantern: 60,
    bench: 80,
    birdhouse: 100,
    pond: 150,
  },
  dailyRewards: [10, 15, 20, 25, 30, 40, 60],
  questWaterTarget: 2,
  questRewards: { water: 20, fertilize: 15, happy: 15 },
};
