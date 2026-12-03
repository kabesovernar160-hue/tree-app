export const SPECIES_IDS = ['oak', 'sakura', 'spruce', 'apple'] as const;
export type SpeciesId = (typeof SPECIES_IDS)[number];

export interface SpeciesInfo {
  id: SpeciesId;
  /** Название вида в именительном падеже: «Сакура» */
  title: string;
  emoji: string;
  description: string;
}

export const SPECIES: Record<SpeciesId, SpeciesInfo> = {
  oak: { id: 'oak', title: 'Дуб', emoji: '🌳', description: 'Крепкий и надёжный. Растёт с могучей кроной.' },
  sakura: { id: 'sakura', title: 'Сакура', emoji: '🌸', description: 'Нежные розовые облака цветов.' },
  spruce: { id: 'spruce', title: 'Ель', emoji: '🌲', description: 'Вечнозелёная красавица из ярусов-лапок.' },
  apple: { id: 'apple', title: 'Яблоня', emoji: '🍎', description: 'Сначала цветёт, а потом дарит яблоки.' },
};

export const SPECIES_LIST: SpeciesInfo[] = SPECIES_IDS.map((id) => SPECIES[id]);

export function isSpeciesId(v: unknown): v is SpeciesId {
  return typeof v === 'string' && (SPECIES_IDS as readonly string[]).includes(v);
}
