/** Обычные виды — за монеты */
export const REGULAR_SPECIES_IDS = ['oak', 'sakura', 'spruce', 'apple'] as const;
/**
 * Редкие виды — красивее и приносят больше монет (config.ts → speciesIncome).
 * Покупаются за премиум-валюту (кристаллы, premium.ts). ПОКА ЗАГЛУШКА: валюты и её покупки ещё нет
 * (Telegram Stars — этап 6 ROADMAP), посадить можно только в бете с DEV_TOOLS=true.
 */
export const PREMIUM_SPECIES_IDS = ['maple', 'wisteria', 'moon'] as const;
export const SPECIES_IDS = [...REGULAR_SPECIES_IDS, ...PREMIUM_SPECIES_IDS] as const;

export type RegularSpeciesId = (typeof REGULAR_SPECIES_IDS)[number];
export type PremiumSpeciesId = (typeof PREMIUM_SPECIES_IDS)[number];
export type SpeciesId = RegularSpeciesId | PremiumSpeciesId;

export interface SpeciesInfo {
  id: SpeciesId;
  /** Название вида в именительном падеже: «Сакура» */
  title: string;
  emoji: string;
  description: string;
  /** Редкий вид: за кристаллы, доход выше */
  premium: boolean;
}

export const SPECIES: Record<SpeciesId, SpeciesInfo> = {
  oak: { id: 'oak', title: 'Дуб', emoji: '🌳', description: 'Крепкий и надёжный. Растёт с могучей кроной.', premium: false },
  sakura: { id: 'sakura', title: 'Сакура', emoji: '🌸', description: 'Нежные розовые облака цветов.', premium: false },
  spruce: { id: 'spruce', title: 'Ель', emoji: '🌲', description: 'Вечнозелёная красавица из ярусов-лапок.', premium: false },
  apple: { id: 'apple', title: 'Яблоня', emoji: '🍎', description: 'Сначала цветёт, а потом дарит яблоки.', premium: false },
  maple: { id: 'maple', title: 'Огненный клён', emoji: '🍁', description: 'Пылает алым и золотом, листья кружатся на ветру.', premium: true },
  wisteria: { id: 'wisteria', title: 'Глициния', emoji: '🪻', description: 'Водопад сиреневых гроздьев под зелёным зонтиком.', premium: true },
  moon: { id: 'moon', title: 'Лунное дерево', emoji: '🌙', description: 'Светится звёздной пыльцой и растит в кроне полумесяц.', premium: true },
};

export const SPECIES_LIST: SpeciesInfo[] = SPECIES_IDS.map((id) => SPECIES[id]);
export const REGULAR_SPECIES_LIST: SpeciesInfo[] = REGULAR_SPECIES_IDS.map((id) => SPECIES[id]);
export const PREMIUM_SPECIES_LIST: SpeciesInfo[] = PREMIUM_SPECIES_IDS.map((id) => SPECIES[id]);

export function isSpeciesId(v: unknown): v is SpeciesId {
  return typeof v === 'string' && (SPECIES_IDS as readonly string[]).includes(v);
}

export function isPremiumSpecies(v: unknown): v is PremiumSpeciesId {
  return typeof v === 'string' && (PREMIUM_SPECIES_IDS as readonly string[]).includes(v);
}
