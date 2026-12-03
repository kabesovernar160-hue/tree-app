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

export const STAGE_NAMES = ['Семечко', 'Росток', 'Саженец', 'Молодое дерево', 'Большое дерево'] as const;

export const DEFAULT_CONFIG: GameConfig = {
  waterCooldownHours: 8,
  healthyHours: 24,
  deadHours: 72,
  wiltingThreshold: 50,
  stageThresholds: [0, 3, 7, 14, 30],
  maxSlots: 6,
  nameMinLength: 1,
  nameMaxLength: 16,
  seedPrices: { oak: 40, apple: 60, spruce: 90, sakura: 120 },
  firstTreeFree: true,
  incomePerHour: [0, 1, 2, 4, 6],
};
