/**
 * «Характер» конкретного дерева: из seed (обычно tree.id) детерминированно выводятся
 * пропорции, наклон, оттенок кроны, цвет плодов и раскладка веток. Один и тот же seed
 * даёт одно и то же дерево на всех стадиях и во всех местах приложения.
 * Без seed — нейтральный «эталон» вида (превью в шторке посадки).
 */
import { SPECIES_IDS, type SpeciesId } from '@tree/shared';

/** mulberry32 — маленький детерминированный ГСЧ, возвращает числа в [0, 1) */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface TreeTraits {
  /** Множитель высоты, ~0.88..1.08 */
  heightK: number;
  /** Множитель ширины кроны, ~0.84..1.16 */
  widthK: number;
  /** Густота кроны 0..1: больше «облаков», у ели — лишний ярус */
  density: number;
  /** Наклон ствола, -1..1 */
  lean: number;
  /** Сдвиг оттенка кроны к одному из вариантов вида: -1..1 (0 — эталонный цвет) */
  tint: number;
  /** Цвет плодов (яблоня) */
  fruit: string;
  /** Зерно для раскладки кроны и веток */
  layoutSeed: number;
}

export const FRUIT_COLORS = ['#E5483B', '#F2B53A', '#9CCB4A', '#D8433A', '#F07A3A'] as const;

export const NEUTRAL_TRAITS: TreeTraits = { heightK: 1, widthK: 1, density: 0.5, lean: 0, tint: 0, fruit: FRUIT_COLORS[0], layoutSeed: 1 };

export function traitsFor(species: SpeciesId, seed: number | undefined): TreeTraits {
  if (seed === undefined) return NEUTRAL_TRAITS;
  const r = rng(Math.imul(seed + 1, 2654435761) ^ (SPECIES_IDS.indexOf(species) * 40503));
  const between = (a: number, b: number) => a + (b - a) * r();
  return {
    heightK: between(0.88, 1.08),
    widthK: between(0.84, 1.16),
    density: r(),
    lean: between(-1, 1),
    tint: between(-1, 1),
    fruit: FRUIT_COLORS[Math.floor(r() * FRUIT_COLORS.length)],
    layoutSeed: Math.floor(r() * 2 ** 31),
  };
}
