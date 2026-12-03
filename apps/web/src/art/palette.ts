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
}

export const PALETTES: Record<SpeciesId, SpeciesPalette> = {
  oak: { dark: '#3F8A3A', main: '#5FAE4A', light: '#94D46E', trunk: '#8B5A3C', trunkDark: '#6B4429', dry: '#B59B55' },
  sakura: { dark: '#E07FA6', main: '#F5A9C6', light: '#FFDCE8', trunk: '#6A4237', trunkDark: '#4E2F28', dry: '#C9A28E' },
  spruce: { dark: '#2C7356', main: '#3F9A72', light: '#78CBA0', trunk: '#7A4E33', trunkDark: '#5C3A25', dry: '#8E9A5E' },
  apple: { dark: '#4B9440', main: '#6DBB52', light: '#A3DC7E', trunk: '#8B5A3C', trunkDark: '#6B4429', dry: '#B5A055' },
};

export const SPROUT_GREEN = { dark: '#4E9A3C', main: '#74C25A', light: '#A8E089' };

function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Линейно смешивает цвет a с b: t=0 → a, t=1 → b */
export function mix(a: string, b: string, t: number): string {
  if (t <= 0) return a;
  const [r1, g1, b1] = hex(a);
  const [r2, g2, b2] = hex(b);
  const f = (x: number, y: number) => Math.round(x + (y - x) * Math.min(1, t));
  return `rgb(${f(r1, r2)},${f(g1, g2)},${f(b1, b2)})`;
}

/** Палитра с учётом жажды: dryness 0..1 */
export function paletteFor(species: SpeciesId, dryness: number): SpeciesPalette {
  const p = PALETTES[species];
  const t = dryness * 0.85;
  return { ...p, dark: mix(p.dark, p.dry, t), main: mix(p.main, p.dry, t), light: mix(p.light, p.dry, t * 0.8) };
}

/** Цвета ростка с учётом жажды */
export function sproutFor(dryness: number) {
  const t = dryness * 0.85;
  const dry = '#B9A35A';
  return { dark: mix(SPROUT_GREEN.dark, dry, t), main: mix(SPROUT_GREEN.main, dry, t), light: mix(SPROUT_GREEN.light, dry, t * 0.8) };
}
