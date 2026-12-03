/**
 * Рисунок дерева. ВЛАДЕЛЕЦ: часть A (см. docs/STAGE2_PLAN.md). Props — часть контракта, не менять без договорённости.
 *
 * Геометрия: viewBox 0 0 200 240, основание ствола — точка (100, 240), т.е. нижний центр.
 * Земля/участок НЕ рисуются — их рисует сцена. Компонент заполняет контейнер по ширине
 * (или задайте size), высота = ширина * 1.2.
 *
 * Сейчас это ЗАГЛУШКА с простыми формами; полноценные рисунки и анимации — в feat/s2-tree-art.
 */
import type { SpeciesId } from '@tree/shared';

export interface TreeArtProps {
  species: SpeciesId;
  /** 0..4 */
  stage: number;
  /** 0..100; ниже порога дерево никнет и тускнеет. По умолчанию 100 */
  water?: number;
  /** true на время анимации полива (~1.2 с) — листья дрожат */
  watering?: boolean;
  /** Ширина в px; без неё — 100% ширины контейнера */
  size?: number;
  /** Сдвиг фазы покачивания, чтобы деревья в парке качались не синхронно (например, slotIndex) */
  swayPhase?: number;
  className?: string;
}

const COLORS: Record<SpeciesId, string> = { oak: '#5DA84A', sakura: '#F4A6C1', spruce: '#3E8E6E', apple: '#6DBA4F' };

export function TreeArt({ species, stage, size, className }: TreeArtProps) {
  const s = Math.max(0, Math.min(4, stage));
  const h = [10, 50, 100, 150, 200][s];
  const r = [0, 14, 30, 48, 64][s];
  return (
    <svg viewBox="0 0 200 240" width={size} height={size ? size * 1.2 : undefined} className={className}
      style={size ? undefined : { width: '100%', height: 'auto' }} aria-hidden>
      {s === 0 ? (
        <ellipse cx="100" cy="232" rx="10" ry="7" fill="#8D5A2B" />
      ) : (
        <>
          <rect x={100 - (2 + s * 2)} y={240 - h} width={4 + s * 4} height={h} rx="3" fill="#7A5230" />
          <circle cx="100" cy={240 - h} r={r} fill={COLORS[species]} />
        </>
      )}
    </svg>
  );
}
