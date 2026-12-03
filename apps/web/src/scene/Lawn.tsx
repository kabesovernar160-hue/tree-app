/** Газон сада: полосы «стриженой» травы, кусты по горизонту, дорожка, цветочки. Размеры — в px экрана. */
import { useMemo } from 'react';
import type { ScenePalette } from './palette';

interface Props {
  width: number;
  height: number;
  horizonY: number;
  pathHalf: (y: number) => number;
  /** Линии рядов — по ним полосы газона */
  rowsY: number[];
  pal: ScenePalette;
  night: boolean;
}

function rnd(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export function Lawn({ width: W, height: H, horizonY: hy, pathHalf, rowsY, pal, night }: Props) {
  const tufts = useMemo(() => {
    const r = rnd(7);
    return Array.from({ length: 26 }, () => {
      const y = hy + 14 + r() * (H - hy - 20);
      let x = r() * W;
      const half = pathHalf(y);
      if (Math.abs(x - W / 2) < half + 8) x = x < W / 2 ? W / 2 - half - 14 - r() * 30 : W / 2 + half + 14 + r() * 30;
      const k = 0.6 + ((y - hy) / (H - hy)) * 0.7;
      return { x, y, k, flower: r() < 0.4, c: ['#FFD166', '#FF8FA3', '#FFFFFF', '#C3A6FF'][Math.floor(r() * 4)] };
    });
  }, [W, H, hy, pathHalf]);

  // Дорожка: трапеция с мягкими краями и камушками
  const steps = 14;
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const y = hy + 6 + ((H - hy) * i) / steps;
    const wob = Math.sin(i * 1.3) * 3;
    left.push(`${W / 2 - pathHalf(y) + wob},${y}`);
    right.push(`${W / 2 + pathHalf(y) + wob},${y}`);
  }
  const pathD = `M${left.join(' L')} L${right.reverse().join(' L')} Z`;
  const stones = Array.from({ length: 9 }, (_, i) => {
    const y = hy + 22 + ((H - hy - 30) * (i + 0.5)) / 9;
    const k = 0.5 + ((y - hy) / (H - hy)) * 0.9;
    return { x: W / 2 + (i % 2 ? 1 : -1) * pathHalf(y) * 0.35, y, rx: 9 * k, ry: 4 * k };
  });

  // Полосы газона: светлые «ленты» между рядами
  const bands = [hy, ...[...rowsY].reverse(), H];

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 0, top: 0, display: 'block' }} aria-hidden>
      <defs>
        <linearGradient id="lawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.grass} />
          <stop offset="1" stopColor={pal.grassDark} />
        </linearGradient>
        <linearGradient id="path" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? '#6E6450' : '#E9D3A6'} />
          <stop offset="1" stopColor={night ? '#5A5040' : '#D9B983'} />
        </linearGradient>
      </defs>
      <rect x="0" y={hy} width={W} height={H - hy} fill="url(#lawn)" />
      {bands.slice(0, -1).map((y0, i) => i % 2 === 1 && (
        <rect key={i} x="0" y={y0} width={W} height={bands[i + 1] - y0} fill="#fff" opacity={night ? 0.03 : 0.07} />
      ))}
      {/* кусты по горизонту */}
      {Array.from({ length: Math.ceil(W / 26) + 1 }, (_, i) => (
        <circle key={i} cx={i * 26 + ((i * 7) % 9)} cy={hy + 2} r={14 + ((i * 5) % 7)} fill={pal.hillNear} />
      ))}
      <rect x="0" y={hy + 2} width={W} height="12" fill={pal.hillNear} />
      <path d={pathD} fill="url(#path)" />
      <path d={pathD} fill="none" stroke={night ? 'rgba(0,0,0,.2)' : 'rgba(150,110,60,.25)'} strokeWidth="2" />
      {stones.map((s, i) => <ellipse key={i} cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} fill={night ? '#7d735e' : '#F6E6C4'} />)}
      {tufts.map((t, i) => (
        <g key={i} transform={`translate(${t.x} ${t.y}) scale(${t.k})`}>
          {t.flower ? (
            <g>
              {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-3.4" rx="2.5" ry="3.2" fill={t.c} transform={`rotate(${a})`} opacity={night ? 0.6 : 1} />)}
              <circle r="1.9" fill="#FFB347" />
            </g>
          ) : (
            <path d="M-6 0 Q-6 -8 -9 -12 M0 0 Q0 -10 2 -14 M6 0 Q7 -7 10 -10" stroke="rgba(30,70,20,.35)" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          )}
        </g>
      ))}
    </svg>
  );
}
