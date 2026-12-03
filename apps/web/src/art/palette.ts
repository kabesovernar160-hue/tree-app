import type { SpeciesId } from '@tree/shared';

export interface SpeciesPalette {
  /** Тень кроны */
  dark: string;
  /** Основной цвет кроны */
  main: string;
  /** Блики */
  light: string;
  trunk: string;
  trunkDark: string;
  /** Цвет кроны у засохшего дерева (к нему смешиваем при жажде) */
  dry: string;
  /** Акцент редких видов: золотые листья клёна, грозди глицинии, свечение лунного дерева */
  accent?: string;
  accentLight?: string;
}

export const PALETTES: Record<SpeciesId, SpeciesPalette> = {
  oak: { dark: '#3F8A3A', main: '#5FAE4A', light: '#94D46E', trunk: '#8B5A3C', trunkDark: '#6B4429', dry: '#B59B55' },
  sakura: { dark: '#E07FA6', main: '#F5A9C6', light: '#FFDCE8', trunk: '#6A4237', trunkDark: '#4E2F28', dry: '#C9A28E' },
  spruce: { dark: '#2C7356', main: '#3F9A72', light: '#78CBA0', trunk: '#7A4E33', trunkDark: '#5C3A25', dry: '#8E9A5E' },
  apple: { dark: '#4B9440', main: '#6DBB52', light: '#A3DC7E', trunk: '#8B5A3C', trunkDark: '#6B4429', dry: '#B5A055' },
  // редкие виды
  maple: { dark: '#B3361D', main: '#E85A2B', light: '#FFA24A', trunk: '#5E4034', trunkDark: '#45302A', dry: '#A88A5E', accent: '#FFCE3A', accentLight: '#FFF0A3' },
  wisteria: { dark: '#4C8A3E', main: '#6DAE55', light: '#A6D98A', trunk: '#6E5544', trunkDark: '#52402F', dry: '#B5A055', accent: '#9A66DD', accentLight: '#E3CDFB' },
  moon: { dark: '#2B3887', main: '#4E63CF', light: '#9DB8FF', trunk: '#D5DAEC', trunkDark: '#9AA2C4', dry: '#8E8FA8', accent: '#DCE8FF', accentLight: '#FFFFFF' },
};

export const SPROUT_GREEN = { dark: '#4E9A3C', main: '#74C25A', light: '#A8E089' };

function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Линейно смешивает цвет a с b: t=0 → a, t=1 → b. Возвращает #rrggbb, так что результат можно смешивать дальше */
export function mix(a: string, b: string, t: number): string {
  if (t <= 0) return a;
  const [r1, g1, b1] = hex(a);
  const [r2, g2, b2] = hex(b);
  const f = (x: number, y: number) => Math.round(x + (y - x) * Math.min(1, t)).toString(16).padStart(2, '0');
  return `#${f(r1, r2)}${f(g1, g2)}${f(b1, b2)}`;
}

/**
 * Два «полюса» оттенка кроны для каждого вида: tint -1 тянет к первому, +1 ко второму.
 * Дуб: оливковый ↔ глубокий изумрудный; сакура: почти белая ↔ насыщенно-розовая;
 * ель: голубая ↔ травянисто-зелёная; яблоня: салатовая ↔ тёмно-зелёная;
 * клён: золотой ↔ малиновый; глициния (листва): салатовая ↔ тёмная; лунное: бирюзовое ↔ фиолетовое.
 */
const TINTS: Record<SpeciesId, readonly [string, string]> = {
  oak: ['#9AA83A', '#1F7A55'],
  sakura: ['#FFF1F5', '#E2508C'],
  spruce: ['#4E9CB0', '#4F9A3A'],
  apple: ['#A6CF45', '#2F7D35'],
  maple: ['#F2A93A', '#C01F3C'],
  wisteria: ['#8FBF4A', '#3F8A5A'],
  moon: ['#3B9CC9', '#7A4FD0'],
};

/** Полюса оттенка акцента: золотой ↔ оранжевый клён, бело-сиреневые ↔ фиолетовые грозди, белый ↔ бирюзовый свет */
const ACCENT_TINTS: Partial<Record<SpeciesId, readonly [string, string]>> = {
  maple: ['#FFE680', '#FF8A3D'],
  wisteria: ['#F2E8FF', '#6A3FB8'],
  moon: ['#FFFFFF', '#9FE8FF'],
};
const TINT_STRENGTH = 0.38;

/** Палитра с учётом индивидуального оттенка (tint -1..1) и жажды (dryness 0..1) */
export function paletteFor(species: SpeciesId, dryness: number, tint = 0): SpeciesPalette {
  const base = PALETTES[species];
  const pole = TINTS[species][tint < 0 ? 0 : 1];
  const k = Math.abs(tint) * TINT_STRENGTH;
  const p = { ...base, dark: mix(base.dark, pole, k * 0.8), main: mix(base.main, pole, k), light: mix(base.light, pole, k * 0.7) };
  const accentPole = ACCENT_TINTS[species]?.[tint < 0 ? 0 : 1];
  if (p.accent && accentPole) p.accent = mix(p.accent, accentPole, Math.abs(tint) * 0.45);
  const t = dryness * 0.85;
  return {
    ...p,
    dark: mix(p.dark, p.dry, t),
    main: mix(p.main, p.dry, t),
    light: mix(p.light, p.dry, t * 0.8),
    accent: p.accent && mix(p.accent, p.dry, t * 0.8),
    accentLight: p.accentLight && mix(p.accentLight, p.dry, t * 0.6),
  };
}

/** Цвета ростка с учётом жажды */
export function sproutFor(dryness: number) {
  const t = dryness * 0.85;
  const dry = '#B9A35A';
  return { dark: mix(SPROUT_GREEN.dark, dry, t), main: mix(SPROUT_GREEN.main, dry, t), light: mix(SPROUT_GREEN.light, dry, t * 0.8) };
}
