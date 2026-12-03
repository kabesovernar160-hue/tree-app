import type { TimeOfDay } from '../hooks/useTimeOfDay';
import { SCENE } from './palette';

/** Два слоя холмов; рисуются по нижнему краю родителя */
export function Hills({ tod, height = 140 }: { tod: TimeOfDay; height?: number }) {
  const p = SCENE[tod];
  return (
    <svg viewBox="0 0 400 140" preserveAspectRatio="none" aria-hidden
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height, transition: 'all 1.5s' }}>
      <path d="M0 70 Q60 20 130 55 T260 45 T400 50 V140 H0 Z" fill={p.hillFar} style={{ transition: 'fill 1.5s' }} />
      {/* деревца на дальнем холме */}
      {[[40, 52], [70, 44], [300, 40], [330, 46], [355, 44]].map(([x, y], i) => (
        <g key={i} fill={p.hillNear} style={{ transition: 'fill 1.5s' }}>
          <rect x={x - 1.5} y={y} width="3" height="10" />
          <circle cx={x} cy={y - 2} r={7 + (i % 2) * 2} />
        </g>
      ))}
      <path d="M0 100 Q90 60 190 92 T400 85 V140 H0 Z" fill={p.hillNear} style={{ transition: 'fill 1.5s' }} />
    </svg>
  );
}
