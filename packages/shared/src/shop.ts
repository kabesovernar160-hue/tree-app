/**
 * Каталог магазина и заданий дня. Цены и награды — в config.ts (shopPrices, questRewards).
 */
export const CONSUMABLE_IDS = ['fertilizer', 'shield'] as const;
export type ConsumableId = (typeof CONSUMABLE_IDS)[number];

/** Декор парка: купленный предмет стоит на своём месте в сцене */
export const DECOR_IDS = ['flowers', 'mushrooms', 'fence', 'lantern', 'bench', 'birdhouse', 'pond'] as const;
export type DecorId = (typeof DECOR_IDS)[number];

export type ShopItemId = ConsumableId | DecorId;

export interface ShopItemInfo {
  id: ShopItemId;
  kind: 'consumable' | 'decor';
  title: string;
  description: string;
}

export const SHOP_ITEMS: Record<ShopItemId, ShopItemInfo> = {
  fertilizer: { id: 'fertilizer', kind: 'consumable', title: 'Удобрение', description: '+1 к росту дерева. Одному дереву — раз в сутки.' },
  shield: { id: 'shield', kind: 'consumable', title: 'Щит серии', description: 'Спасёт серию поливов, если пропустишь день.' },
  flowers: { id: 'flowers', kind: 'decor', title: 'Клумба', description: 'Яркие цветы у дорожки.' },
  mushrooms: { id: 'mushrooms', kind: 'decor', title: 'Грибочки', description: 'Мухоморная семейка на газоне.' },
  fence: { id: 'fence', kind: 'decor', title: 'Заборчик', description: 'Деревянная ограда вокруг сада.' },
  lantern: { id: 'lantern', kind: 'decor', title: 'Фонарь', description: 'Тёплый свет по вечерам.' },
  bench: { id: 'bench', kind: 'decor', title: 'Скамейка', description: 'Присесть и полюбоваться садом.' },
  birdhouse: { id: 'birdhouse', kind: 'decor', title: 'Скворечник', description: 'Птичкам тоже нужен дом.' },
  pond: { id: 'pond', kind: 'decor', title: 'Пруд', description: 'Маленький пруд с кувшинками.' },
};

export const SHOP_ITEM_IDS = [...CONSUMABLE_IDS, ...DECOR_IDS] as const;

export function isShopItemId(v: unknown): v is ShopItemId {
  return typeof v === 'string' && (SHOP_ITEM_IDS as readonly string[]).includes(v);
}
export function isDecorId(v: unknown): v is DecorId {
  return typeof v === 'string' && (DECOR_IDS as readonly string[]).includes(v);
}

/** Задания дня (обновляются в 00:00 UTC) */
export const QUEST_IDS = ['water', 'fertilize', 'happy'] as const;
export type QuestId = (typeof QUEST_IDS)[number];

export function isQuestId(v: unknown): v is QuestId {
  return typeof v === 'string' && (QUEST_IDS as readonly string[]).includes(v);
}
