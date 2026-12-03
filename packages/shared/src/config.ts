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
  seedPrices: Readonly<Record<'oak' | 'sakura' | 'spruce' | 'apple', number>>;
  /** Первое дерево в парке — бесплатно */
  firstTreeFree: boolean;
  /** Доход дерева в час по стадиям (индекс = стадия). Пока дерево хочет пить — 0 */
  incomePerHour: readonly number[];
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
  firstTreeFree: true,
  incomePerHour: [0, 1, 1, 2, 3, 4, 5, 6],
};
