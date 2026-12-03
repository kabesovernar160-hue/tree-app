/**
 * SVG-рисунки видов. Система координат: viewBox 0 0 200 240, основание ствола — (100, 240).
 *
 * Стадии (см. STAGE_NAMES): 0 семечко, 1 проросток, 2 росток — нарисованы вручную;
 * 3 саженец … 7 вековое дерево — строятся генератором своего вида: у каждой стадии больше веток,
 * гуще крона и свои детали (цветы, плоды, шишки, корни, дупло).
 * Индивидуальность дерева задаёт TreeTraits (см. traits.ts): пропорции, наклон, раскладка кроны.
 */
import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import type { SpeciesId } from '@tree/shared';
import { mix, sproutFor, type SpeciesPalette } from './palette';
import { rng, type TreeTraits } from './traits';

type Circle = readonly [x: number, y: number, r: number];

/** Пушистая крона: тёмный слой, основной (чуть выше и меньше), блики на верхних «облаках» */
function Crown({ circles, pal }: { circles: Circle[]; pal: SpeciesPalette }) {
  const byTop = [...circles].sort((a, b) => a[1] - a[2] - (b[1] - b[2]));
  const lit = byTop.slice(0, Math.max(2, Math.ceil(circles.length / 3)));
  return (
    <g>
      {circles.map(([x, y, r], i) => <circle key={`d${i}`} cx={x} cy={y} r={r} fill={pal.dark} />)}
      {circles.map(([x, y, r], i) => <circle key={`m${i}`} cx={x - r * 0.06} cy={y - r * 0.14} r={r * 0.84} fill={pal.main} />)}
      {lit.map(([x, y, r], i) => <circle key={`h${i}`} cx={x - r * 0.3} cy={y - r * 0.42} r={r * 0.28} fill={pal.light} opacity={0.75} />)}
    </g>
  );
}

/** Сужающийся ствол от основания (100, 240) до точки (topX, topY) */
function trunkPath(wb: number, wt: number, topX: number, topY: number, bend = 0): string {
  const flare = wb * 0.35;
  const midY = (240 + topY) / 2;
  const midX = 100 + (topX - 100) * 0.3 + bend;
  return [
    `M${100 - wb / 2 - flare} 240`,
    `C${100 - wb / 2} 236 ${midX - (wb + wt) / 4} ${midY} ${topX - wt / 2} ${topY}`,
    `L${topX + wt / 2} ${topY}`,
    `C${midX + (wb + wt) / 4} ${midY} ${100 + wb / 2} 236 ${100 + wb / 2 + flare} 240 Z`,
  ].join(' ');
}

function Trunk({ d, pal, branches = [] }: { d: string; pal: SpeciesPalette; branches?: { d: string; w: number }[] }) {
  return (
    <g>
      {branches.map((b, i) => (
        <path key={i} d={b.d} stroke={pal.trunk} strokeWidth={b.w} strokeLinecap="round" fill="none" />
      ))}
      <path d={d} fill={pal.trunk} />
      {/* теневая сторона ствола */}
      <path d={d} fill={pal.trunkDark} clipPath="url(#trunk-shade)" opacity={0.55} />
    </g>
  );
}

/** Корни векового дерева, выступающие из земли */
function Roots({ wb, pal }: { wb: number; pal: SpeciesPalette }) {
  const w = wb / 2;
  return (
    <g fill={pal.trunk}>
      <path d={`M${100 - w} 232 Q${100 - w - 12} 236 ${100 - w - 26} 240 L${100 - w + 4} 240 Z`} />
      <path d={`M${100 + w} 230 Q${100 + w + 14} 236 ${100 + w + 30} 240 L${100 + w - 4} 240 Z`} />
      <path d={`M${100 - w * 0.2} 234 Q${100 - w * 0.6} 238 ${100 - w * 1.1} 240 L${100 + w * 0.3} 240 Z`} fill={pal.trunkDark} />
    </g>
  );
}

/**
 * Раскладывает n «облаков» по эллипсу кроны (cx, cy, rx, ry): ядро в центре и кольцо вокруг.
 * Внешняя граница кроны получается ≈ rx × ry. Круги не выходят за viewBox.
 */
function ringCircles(r: () => number, cx: number, cy: number, rx: number, ry: number, n: number, rMin: number, rMax: number): Circle[] {
  const out: Circle[] = [[cx, cy, Math.min(rx, ry) * 0.78]];
  const start = r() * Math.PI * 2;
  for (let i = 0; i < n - 1; i++) {
    const a = start + (i / (n - 1)) * Math.PI * 2 + (r() - 0.5) * 0.6;
    const rad = rMin + (rMax - rMin) * r();
    const k = 0.86 + 0.14 * r();
    const x = cx + Math.cos(a) * Math.max(0, rx - rad * 0.9) * k;
    const y = cy + Math.sin(a) * Math.max(0, ry - rad * 0.9) * k;
    out.push([clamp(x, rad + 2, 198 - rad), Math.max(y, rad + 2), rad]);
  }
  return out;
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

/** Случайные точки внутри эллипса — для цветов и плодов */
function scatter(r: () => number, cx: number, cy: number, rx: number, ry: number, n: number): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + r() * 0.9;
    const d = 0.35 + 0.55 * Math.sqrt(r());
    return [cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d] as [number, number];
  });
}

/** Общие defs: правая половина для тени ствола */
export function ArtDefs() {
  return (
    <defs>
      <clipPath id="trunk-shade">
        <rect x="102" y="0" width="100" height="240" />
      </clipPath>
      {/* свечение лунного дерева и его семечка-жемчужины */}
      <radialGradient id="art-orb">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity="1" />
        <stop offset="0.45" stopColor="#D6E4FF" stopOpacity="0.75" />
        <stop offset="1" stopColor="#9DB8FF" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="art-pearl" cx="0.35" cy="0.35">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="1" stopColor="#A9BDF5" />
      </radialGradient>
    </defs>
  );
}

// ---------- Стадия 0: семечко ----------

export function Seed({ species }: { species: SpeciesId }) {
  return <g transform="translate(100 240) scale(1.5) translate(-100 -240)"><SeedShape species={species} /></g>;
}

function SeedShape({ species }: { species: SpeciesId }) {
  switch (species) {
    case 'oak': // жёлудь
      return (
        <g>
          <ellipse cx="100" cy="226" rx="10" ry="12" fill="#C98A4B" />
          <ellipse cx="97" cy="223" rx="3" ry="5" fill="#E2AE73" />
          <path d="M88 220 Q100 206 112 220 Z" fill="#7A4E2D" />
          <path d="M100 210 L101 204" stroke="#7A4E2D" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'spruce': // шишечка
      return (
        <g>
          <ellipse cx="100" cy="226" rx="9" ry="13" fill="#9A6236" />
          {[216, 222, 228, 234].map((y) => (
            <path key={y} d={`M92 ${y} Q100 ${y + 5} 108 ${y}`} stroke="#6E4224" strokeWidth="2" fill="none" />
          ))}
        </g>
      );
    case 'sakura': // косточка с розовым отблеском
      return (
        <g>
          <ellipse cx="100" cy="228" rx="10" ry="9" fill="#B9776A" />
          <ellipse cx="97" cy="225" rx="4" ry="3" fill="#F2B8C6" opacity="0.8" />
        </g>
      );
    case 'maple': // крылатка
      return (
        <g>
          <path d="M99 230 Q86 214 89 200 Q100 207 104 228 Z" fill="#E7A157" />
          <path d="M100 228 Q93 214 92 204" stroke="#C47A35" strokeWidth="1.2" fill="none" />
          <ellipse cx="101.5" cy="231" rx="5.5" ry="4.5" fill="#A4522B" />
          <ellipse cx="100" cy="229.5" rx="1.8" ry="1.4" fill="#D98A55" />
        </g>
      );
    case 'wisteria': // стручок с бобами
      return (
        <g>
          <path d="M84 233 Q99 220 117 227 Q103 239 84 233 Z" fill="#8BA65E" />
          {[92, 100, 108].map((x) => <ellipse key={x} cx={x} cy={230 - (x - 92) * 0.25} rx="3.2" ry="2.4" fill="#A7C276" />)}
          <path d="M117 227 L121 224" stroke="#6E8A47" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'moon': // светящаяся жемчужина
      return (
        <g>
          <circle cx="100" cy="228" r="14" fill="url(#art-orb)" opacity="0.7" />
          <circle cx="100" cy="228" r="8.5" fill="url(#art-pearl)" />
          <path d="M96 223 Q99 221 102 222" stroke="#FFFFFF" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'apple': // яблочное семечко
      return (
        <g>
          <path d="M100 214 Q112 226 100 238 Q88 226 100 214 Z" fill="#5A3523" />
          <ellipse cx="97" cy="226" rx="2.5" ry="5" fill="#8A5A3E" />
        </g>
      );
  }
}

// ---------- Стадия 1: проросток ----------

/** Семечко треснуло, из него тянется петелька-побег с двумя крошечными листиками */
export function Germ({ species, droop }: { species: SpeciesId; droop: number }) {
  const g = sproutFor(droop);
  const tilt = 25 * droop;
  return (
    <g transform="translate(100 240) scale(1.5) translate(-100 -240)">
      <SeedShape species={species} />
      <g transform={`rotate(${tilt} 101 214)`}>
        <path d="M101 214 Q98 202 102 195 Q105 190 102 186" stroke={g.dark} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        {species === 'spruce' ? (
          [-40, -15, 15, 40].map((d) => (
            <path key={d} d="M102 187 L102 179" stroke={g.main} strokeWidth="2" strokeLinecap="round" transform={`rotate(${d} 102 187)`} />
          ))
        ) : (
          <>
            <ellipse cx="97" cy="185" rx="5" ry="2.6" fill={g.main} transform="rotate(-28 97 185)" />
            <ellipse cx="107" cy="185" rx="5" ry="2.6" fill={g.light} transform="rotate(28 107 185)" />
          </>
        )}
      </g>
    </g>
  );
}

// ---------- Стадия 2: росток ----------

export function Sprout({ species, pal, droop }: { species: SpeciesId; pal: SpeciesPalette; droop: number }) {
  const g = sproutFor(droop);
  const stem = species === 'sakura' ? '#7A5A4A' : g.dark;
  // у ели, клёна и лунного дерева ростки уже своего цвета (хвоя, багрянец, лунная синева)
  const ownColor = species === 'spruce' || species === 'maple' || species === 'moon';
  const leaf = ownColor ? pal.main : g.main;
  const leafLight = ownColor ? pal.light : g.light;
  const a = 22 * droop; // листья опускаются при жажде

  if (species === 'spruce') {
    return (
      <g>
        <path d="M100 240 L100 200" stroke={stem} strokeWidth="4" strokeLinecap="round" />
        {[-50, -25, 0, 25, 50].map((deg) => (
          <path key={deg} d="M100 202 L100 182" stroke={leaf} strokeWidth="5" strokeLinecap="round"
            transform={`rotate(${deg * (1 - droop * 0.3) + Math.sign(deg) * a} 100 202)`} />
        ))}
        <circle cx="100" cy="184" r="4" fill={leafLight} />
      </g>
    );
  }
  return (
    <g>
      <path d="M100 240 Q97 215 100 192" stroke={stem} strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <g transform={`rotate(${a} 100 196)`}>
        <path d="M100 196 Q80 176 70 192 Q82 206 100 196 Z" fill={leaf} />
        <path d="M98 196 Q84 188 76 192" stroke={leafLight} strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
      <g transform={`rotate(${-a} 100 196)`}>
        <path d="M100 196 Q120 172 132 188 Q120 204 100 196 Z" fill={leaf} />
        <path d="M102 195 Q116 184 126 188" stroke={leafLight} strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
      {species === 'sakura' && <circle cx="100" cy="190" r="5" fill="#F5A9C6" />}
      {species === 'apple' && (
        <path d="M100 194 Q106 180 116 178 Q112 192 100 194 Z" fill={g.light} transform={`rotate(${-a / 2} 100 194)`} />
      )}
    </g>
  );
}


// ---------- Стадии 3–7: от саженца до векового дерева ----------

export interface FullTreeParts {
  trunk: ReactNode;
  crown: ReactNode;
  /** Центр кроны — для искр роста */
  crownCenter: [number, number];
  /** y верхушки рисунка (0 — верх viewBox) */
  top: number;
}

/** Индекс внутри «деревянных» стадий: 0 — саженец (стадия 3) … 4 — вековое (стадия 7) */
export const FIRST_TREE_STAGE = 3;
const pick = <T,>(arr: readonly T[], s: number): T => arr[Math.max(0, Math.min(arr.length - 1, s))];
/** Сколько «облаков» добавить к кроне за густоту (только у подросших деревьев) */
const extra = (t: TreeTraits, s: number) => (s >= 2 ? Math.round(t.density * 2) : 0);

function Flowers({ points, color = '#FFFFFF' }: { points: [number, number][]; color?: string }) {
  return (
    <g>
      {points.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse key={r} cx="0" cy="-4" rx="3" ry="4" fill={color} transform={`rotate(${r})`} />
          ))}
          <circle r="2.2" fill="#FFD166" />
        </g>
      ))}
    </g>
  );
}

function Fruits({ points, color, size = 7 }: { points: [number, number][]; color: string; size?: number }) {
  return (
    <g>
      {points.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d={`M0 ${-size} Q1 ${-size - 4} 3 ${-size - 5}`} stroke="#6B4429" strokeWidth="2" fill="none" strokeLinecap="round" />
          <circle r={size} fill={color} />
          <circle cx={-size * 0.38} cy={-size * 0.38} r={size * 0.32} fill="#FFFFFF" opacity="0.45" />
        </g>
      ))}
    </g>
  );
}

function Cones({ points }: { points: [number, number][] }) {
  return (
    <g>
      {points.map(([x, y], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y + 7} rx="4.2" ry="7.5" fill="#7A4426" />
          <ellipse cx={x - 1.2} cy={y + 5} rx="1.6" ry="3" fill="#B07A4A" />
          <path d={`M${x - 3.6} ${y + 6} L${x + 3.6} ${y + 8} M${x - 3.6} ${y + 10} L${x + 3.6} ${y + 12}`} stroke="#4E2C16" strokeWidth="1.2" />
        </g>
      ))}
    </g>
  );
}

export function buildTree(species: SpeciesId, pal: SpeciesPalette, stage: number, traits: TreeTraits): FullTreeParts {
  const s = stage - FIRST_TREE_STAGE;
  // раскладка зависит от дерева и стадии: при росте крона «перестраивается», но характер остаётся
  const r = rng(traits.layoutSeed + stage * 7919);
  switch (species) {
    case 'oak': return oak(pal, s, traits, r);
    case 'apple': return apple(pal, s, traits, r);
    case 'sakura': return sakura(pal, s, traits, r);
    case 'spruce': return spruce(pal, s, traits, r);
    case 'maple': return maple(pal, s, traits, r);
    case 'wisteria': return wisteria(pal, s, traits, r);
    case 'moon': return moon(pal, s, traits, r);
  }
}

/** Дуб: приземистый, крона шире высоты, толстый ствол с развилками; вековой — с корнями и дуплом */
function oak(pal: SpeciesPalette, s: number, t: TreeTraits, r: () => number): FullTreeParts {
  const H = Math.min(232, pick([72, 108, 148, 188, 224], s) * t.heightK);
  const rx = Math.min(96, H * pick([0.36, 0.44, 0.5, 0.54, 0.58], s) * t.widthK);
  const ry = H * 0.3;
  const top = 240 - H;
  const dx = t.lean * H * 0.05;
  const cx = 100 + dx;
  const cy = top + ry;
  const wb = pick([6, 9, 13, 18, 25], s);
  const wt = wb * 0.55;
  const crownBottom = cy + ry * 0.7;
  const circles = ringCircles(r, cx, cy, rx, ry, pick([4, 6, 8, 10, 13], s) + extra(t, s), ry * 0.42, ry * 0.62);
  const branches = circles.slice(1)
    .filter(([, y]) => y > cy - ry * 0.2)
    .slice(0, pick([2, 2, 3, 4, 5], s))
    .map(([x, y]) => {
      const sy = crownBottom + (240 - crownBottom) * (0.05 + 0.2 * r());
      const sx = 100 + dx * ((240 - sy) / (240 - cy));
      return { d: `M${sx} ${sy} Q${(sx + x) / 2} ${sy - 4} ${x} ${y}`, w: Math.max(2.5, wt * 0.55) };
    });
  const old = s >= 4;
  return {
    top,
    crownCenter: [cx, cy],
    trunk: (
      <g>
        {old && <Roots wb={wb} pal={pal} />}
        <Trunk pal={pal} d={trunkPath(wb, wt, cx, cy, dx * 0.4)} branches={branches} />
        {old && (
          <g>
            <ellipse cx={100 + dx * 0.25} cy={240 - (240 - crownBottom) * 0.45} rx={wb * 0.18} ry={wb * 0.3} fill="#3B2418" />
            <path d={`M${100 - wb * 0.3} ${228} q4 -6 0 -12`} stroke={pal.trunkDark} strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
        )}
      </g>
    ),
    crown: <Crown circles={circles} pal={pal} />,
  };
}

/** Яблоня: низкая развилка на 2–3 ветви, круглая крона; цветёт на стадии 5, плодоносит с 6-й */
function apple(pal: SpeciesPalette, s: number, t: TreeTraits, r: () => number): FullTreeParts {
  const H = Math.min(232, pick([70, 102, 140, 176, 212], s) * t.heightK);
  const rx = Math.min(94, H * pick([0.34, 0.4, 0.44, 0.47, 0.5], s) * t.widthK);
  const ry = H * 0.37;
  const top = 240 - H;
  const dx = t.lean * H * 0.04;
  const cx = 100 + dx;
  const cy = top + ry;
  const wb = pick([5, 8, 11, 15, 20], s);
  const wt = wb * 0.7;
  const forkY = 240 - H * 0.24;
  const forkX = 100 + dx * 0.4;
  const circles = ringCircles(r, cx, cy, rx, ry, pick([4, 5, 7, 9, 11], s) + extra(t, s), ry * 0.4, ry * 0.58);
  const limbs = s === 0 ? [0] : s < 3 ? [-1, 1] : [-1, 0, 1];
  const branches = limbs.map((side) => {
    const ex = cx + side * rx * 0.45;
    const ey = cy + ry * (side === 0 ? 0.1 : 0.25);
    return { d: `M${forkX} ${forkY + 2} Q${forkX + side * rx * 0.35} ${forkY - 6} ${ex} ${ey}`, w: Math.max(3, wt * 0.75) };
  });
  const inner = { cx: cx, cy: cy + ry * 0.05, rx: rx * 0.72, ry: ry * 0.62 };
  return {
    top,
    crownCenter: [cx, cy],
    trunk: (
      <g>
        {s >= 4 && <Roots wb={wb * 0.9} pal={pal} />}
        <Trunk pal={pal} d={trunkPath(wb, wt, forkX, forkY, 0)} branches={branches} />
      </g>
    ),
    crown: (
      <g>
        <Crown circles={circles} pal={pal} />
        {s === 2 && <Flowers points={scatter(r, inner.cx, inner.cy, inner.rx, inner.ry, 9)} color="#FFF4F7" />}
        {s >= 3 && <Fruits points={scatter(r, inner.cx, inner.cy, inner.rx, inner.ry, s === 3 ? 6 : 11)} color={t.fruit} />}
      </g>
    ),
  };
}

/** Сакура: изогнутый тёмный ствол, длинные видимые ветви, плоская «зонтичная» крона из отдельных облаков */
function sakura(pal: SpeciesPalette, s: number, t: TreeTraits, r: () => number): FullTreeParts {
  const H = Math.min(232, pick([70, 104, 140, 176, 210], s) * t.heightK);
  const rx = Math.min(98, H * pick([0.4, 0.52, 0.6, 0.64, 0.68], s) * t.widthK);
  const ry = H * 0.22;
  const top = 240 - H;
  const dx = t.lean * H * 0.09;
  const cy = top + ry * 1.05;
  const wb = pick([5, 8, 11, 14, 19], s);
  const wt = wb * 0.6;
  const trunkTopY = cy + ry * 1.1;
  const trunkTopX = 100 + dx;
  const m = pick([2, 3, 4, 5, 6], s) + (s >= 3 && t.density > 0.6 ? 1 : 0);
  // облака-«зонтики» по ширине кроны; края провисают
  const puffs: [number, number, number][] = Array.from({ length: m }, (_, i) => {
    const u = m === 1 ? 0 : (i / (m - 1)) * 2 - 1;
    const x = clamp(100 + dx * 0.6 + u * rx * 0.72 + (r() - 0.5) * 10, 18, 182);
    const y = cy + Math.abs(u) * ry * 0.7 + (r() - 0.5) * 8;
    return [x, y, ry * (0.75 + 0.25 * r())];
  });
  if (m >= 3) puffs.push([100 + dx * 0.8 + (r() - 0.5) * 12, cy - ry * 0.45, ry * 0.85]);
  const circles: Circle[] = puffs.flatMap(([x, y, pr]) => [
    [clamp(x, pr + 2, 198 - pr), Math.max(y, pr + 2), pr] as Circle,
    [clamp(x - pr * 0.7, pr * 0.7 + 2, 198), y + pr * 0.2, pr * 0.7] as Circle,
    [clamp(x + pr * 0.7, 0, 198 - pr * 0.7), y + pr * 0.15, pr * 0.72] as Circle,
  ]);
  const branches = puffs.map(([x, y]) => ({
    d: `M${trunkTopX} ${trunkTopY} Q${(trunkTopX + x) / 2} ${Math.min(trunkTopY, y) - ry * 0.3} ${x} ${y + 2}`,
    w: Math.max(2.5, wt * 0.6),
  }));
  const blossoms = scatter(r, 100 + dx * 0.6, cy, rx * 0.85, ry * 0.9, pick([4, 7, 10, 13, 16], s));
  return {
    top,
    crownCenter: [100 + dx * 0.6, cy],
    trunk: (
      <g>
        {s >= 4 && <Roots wb={wb} pal={pal} />}
        <Trunk pal={pal} d={trunkPath(wb, wt, trunkTopX, trunkTopY, -t.lean * 10)} branches={branches} />
      </g>
    ),
    crown: (
      <g>
        <Crown circles={circles} pal={pal} />
        {blossoms.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.6 + (i % 3) * 0.6} fill="#FFFFFF" opacity="0.85" />)}
      </g>
    ),
  };
}

/** Ель: ярусы-«лапы», с каждой стадией ярусов больше; со стадии 6 — шишки, вековая — с корнями */
function spruce(pal: SpeciesPalette, s: number, t: TreeTraits, r: () => number): FullTreeParts {
  const H = Math.min(234, pick([74, 110, 150, 190, 228], s) * t.heightK);
  const tiers = pick([2, 3, 4, 5, 6], s) + (s >= 2 && t.density > 0.55 ? 1 : 0);
  const Wb = Math.min(92, H * 0.36 * t.widthK);
  const trunkVisible = H * 0.08 + 4;
  const wb = pick([5, 7, 9, 12, 16], s);
  const yb = 240 - trunkVisible;
  const yt = 240 - H;
  const Hc = yb - yt;
  const th = (Hc * 1.7) / (tiers + 0.7);
  const step = tiers > 1 ? (Hc - th) / (tiers - 1) : 0;
  const dx = t.lean * H * 0.04;
  const tierShapes = Array.from({ length: tiers }, (_, i) => {
    const b = yb - i * step;
    const tp = b - th;
    const w = Wb * (1 - (i / tiers) * 0.8) * (0.92 + 0.16 * r());
    const x = 100 + dx * (i / tiers);
    return { b, tp, w, x };
  });
  const cones = s >= 3
    ? tierShapes.slice(0, s === 3 ? 2 : 4).map(({ b, w, x }, i) => [x + (i % 2 ? 1 : -1) * w * (0.45 + 0.3 * r()), b - 4] as [number, number])
    : [];
  return {
    top: yt,
    crownCenter: [100 + dx / 2, yt + Hc * 0.55],
    trunk: (
      <g>
        {s >= 4 && <Roots wb={wb} pal={pal} />}
        <Trunk pal={pal} d={`M${100 - wb / 2 - 1} 240 L${100 - wb / 2 + 1} ${yb - 10} L${100 + wb / 2 - 1} ${yb - 10} L${100 + wb / 2 + 1} 240 Z`} />
      </g>
    ),
    crown: (
      <g>
        {tierShapes.map(({ b, tp, w, x }, i) => {
          // отступы слоёв пропорциональны ширине яруса, чтобы маленькие ёлки не «ломались»
          const a = Math.min(8, w * 0.28);
          const c = Math.min(14, w * 0.45);
          const sag = Math.min(14, w * 0.35);
          return (
            <g key={i}>
              <path d={`M${x - w} ${b} Q${x} ${b + sag} ${x + w} ${b} L${x + 6} ${tp + 6} Q${x} ${tp - 2} ${x - 6} ${tp + 6} Z`} fill={pal.dark} />
              <path d={`M${x - w + a} ${b - a * 0.75} Q${x} ${b + sag * 0.3} ${x + w - a} ${b - a * 0.75} L${x + 5} ${tp + 10} Q${x} ${tp + 4} ${x - 5} ${tp + 10} Z`} fill={pal.main} />
              <path d={`M${x - w + c} ${b - c * 0.65} Q${x - 8 - w / 4} ${b - 4} ${x - 2} ${tp + 14} Z`} fill={pal.light} opacity="0.55" />
            </g>
          );
        })}
        <Cones points={cones} />
      </g>
    ),
  };
}

// ---------- Редкие виды ----------

/** Мерцающие звёздочки вокруг кроны редких деревьев */
function Twinkles({ points, color, size = 5 }: { points: [number, number][]; color: string; size?: number }) {
  const reduce = useReducedMotion();
  return (
    <g pointerEvents="none">
      {points.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${size / 5})`}>
          <motion.path
            d="M0 -5 L1.3 -1.3 L5 0 L1.3 1.3 L0 5 L-1.3 1.3 L-5 0 L-1.3 -1.3 Z"
            fill={color}
            initial={{ scale: 0.6, opacity: 0.5 }}
            animate={reduce ? { scale: 0.9, opacity: 0.9 } : { scale: [0.3, 1, 0.3], opacity: [0.2, 1, 0.2], rotate: [0, 45, 90] }}
            transition={reduce ? { duration: 0 } : { duration: 2.2 + (i % 3) * 0.6, repeat: Infinity, delay: i * 0.55, ease: 'easeInOut' }}
          />
        </g>
      ))}
    </g>
  );
}

/** Резной кленовый лист, размер ≈ 2 × size */
export const MAPLE_LEAF = 'M0 -6 L1.6 -2.6 L5 -3.6 L3.2 0 L5.8 2 L1.6 2 L0 6 L-1.6 2 L-5.8 2 L-3.2 0 L-5 -3.6 L-1.6 -2.6 Z';

/** Огненный клён: овальная алая крона, резные золотые листья, мерцание; с 5-й стадии роняет листья (TreeArt) */
function maple(pal: SpeciesPalette, s: number, t: TreeTraits, r: () => number): FullTreeParts {
  const H = Math.min(232, pick([72, 108, 148, 188, 226], s) * t.heightK);
  const rx = Math.min(94, H * pick([0.33, 0.39, 0.43, 0.46, 0.5], s) * t.widthK);
  const ry = H * 0.37;
  const top = 240 - H;
  const dx = t.lean * H * 0.05;
  const cx = 100 + dx;
  const cy = top + ry;
  const wb = pick([5, 8, 11, 15, 21], s);
  const wt = wb * 0.5;
  const crownBottom = cy + ry * 0.75;
  const circles = ringCircles(r, cx, cy, rx, ry, pick([5, 7, 9, 11, 13], s) + extra(t, s), ry * 0.36, ry * 0.52);
  const branches = circles.slice(1)
    .filter(([, y]) => y > cy - ry * 0.1)
    .slice(0, pick([2, 2, 3, 3, 4], s))
    .map(([x, y]) => {
      const sy = crownBottom + (240 - crownBottom) * (0.05 + 0.2 * r());
      const sx = 100 + dx * ((240 - sy) / (240 - cy));
      return { d: `M${sx} ${sy} Q${(sx + x) / 2} ${sy - 6} ${x} ${y}`, w: Math.max(2.5, wt * 0.6) };
    });
  const leafSize = pick([4.2, 5, 5.8, 6.6, 7.4], s);
  const leaves = scatter(r, cx, cy - ry * 0.05, rx * 0.88, ry * 0.86, pick([3, 5, 7, 10, 13], s)).map(([x, y], i) => ({
    x, y, rot: r() * 360, k: (leafSize / 6) * (0.8 + 0.4 * r()),
    fill: i % 3 === 0 ? pal.accent : i % 3 === 1 ? pal.light : pal.accentLight,
  }));
  return {
    top,
    crownCenter: [cx, cy],
    trunk: (
      <g>
        {s >= 4 && <Roots wb={wb} pal={pal} />}
        <Trunk pal={pal} d={trunkPath(wb, wt, cx, cy + ry * 0.3, dx * 0.4)} branches={branches} />
      </g>
    ),
    crown: (
      <g>
        <Crown circles={circles} pal={pal} />
        {leaves.map((l, i) => (
          <g key={i} transform={`translate(${l.x} ${l.y}) rotate(${l.rot}) scale(${l.k})`}>
            <path d={MAPLE_LEAF} fill={l.fill} />
            {/* черенок и центральная прожилка — чтобы читался именно кленовый лист */}
            <path d="M0 6 L0 9 M0 5 L0 -4" stroke={pal.dark} strokeWidth="0.7" strokeLinecap="round" opacity="0.7" />
          </g>
        ))}
        <Twinkles points={scatter(r, cx, cy, rx * 1.05, ry, pick([1, 2, 3, 3, 4], s))} color="#FFE27A" size={pick([3, 3.5, 4, 4.5, 5], s)} />
      </g>
    ),
  };
}

/**
 * Кисть глицинии: пышный конус цветков сверху вниз сужается, мягко качается.
 * Тёмная подложка-конус даёт объём, поверх — «цветки»-бусины двух оттенков и светлые блики.
 */
function Cascade({ x, y, len, bead, pal, phase }: { x: number; y: number; len: number; bead: number; pal: SpeciesPalette; phase: number }) {
  const reduce = useReducedMotion();
  const n = Math.max(5, Math.round(len / (bead * 0.62)));
  const accent = pal.accent ?? pal.main;
  const shadow = mix(accent, '#2A1450', 0.35);
  const w = bead * 1.05;
  return (
    <motion.g
      animate={reduce ? { rotate: 0 } : { rotate: [-2.5, 2.5] }}
      transition={{ duration: 2.2 + (phase % 4) * 0.35, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut', delay: (phase % 5) * 0.3 }}
      style={{ originX: 0.5, originY: 0 }}
    >
      <path d={`M${x - w} ${y} Q${x - w * 0.9} ${y + len * 0.6} ${x} ${y + len + bead * 0.4} Q${x + w * 0.9} ${y + len * 0.6} ${x + w} ${y} Z`} fill={shadow} />
      {Array.from({ length: n }, (_, k) => {
        const f = k / (n - 1);
        const rr = bead * (1 - f * 0.6);
        const side = (k % 2 ? 1 : -1) * rr * 0.45;
        const cx = x + side + Math.sin(f * 3 + phase) * bead * 0.2;
        const cy = y + f * len;
        return (
          <g key={k}>
            <circle cx={cx} cy={cy} r={rr} fill={k % 3 === 2 ? pal.accentLight : accent} />
            {k % 2 === 0 && <circle cx={cx - rr * 0.3} cy={cy - rr * 0.3} r={rr * 0.32} fill={pal.accentLight} opacity="0.8" />}
          </g>
        );
      })}
    </motion.g>
  );
}

/** Глициния: перекрученный ствол, плоский зелёный зонтик и водопад сиреневых гроздьев */
function wisteria(pal: SpeciesPalette, s: number, t: TreeTraits, r: () => number): FullTreeParts {
  const H = Math.min(232, pick([70, 104, 140, 176, 212], s) * t.heightK);
  const rx = Math.min(96, H * pick([0.4, 0.5, 0.56, 0.6, 0.64], s) * t.widthK);
  const ry = H * 0.19;
  const top = 240 - H;
  const dx = t.lean * H * 0.07;
  const cx = 100 + dx;
  const cy = top + ry;
  const wb = pick([5, 8, 11, 15, 20], s);
  const wt = wb * 0.55;
  const trunkTop = cy + ry * 0.5;
  const circles = ringCircles(r, cx, cy, rx, ry, pick([4, 6, 8, 10, 12], s) + extra(t, s), ry * 0.55, ry * 0.85);
  const branches = [-1, -0.45, 0.45, 1].slice(0, pick([2, 2, 3, 4, 4], s)).map((u) => ({
    d: `M${cx} ${trunkTop} Q${cx + u * rx * 0.3} ${trunkTop - ry * 0.4} ${cx + u * rx * 0.62} ${cy + ry * 0.15}`,
    w: Math.max(2.5, wt * 0.55),
  }));
  const m = pick([3, 4, 6, 8, 10], s);
  const bead = pick([3.4, 4.4, 5.4, 6.2, 7], s);
  const lenK = pick([0.16, 0.2, 0.24, 0.28, 0.32], s);
  const cascades = Array.from({ length: m }, (_, i) => {
    const u = m === 1 ? 0 : (i / (m - 1)) * 2 - 1 + (r() - 0.5) * 0.12;
    const x = clamp(cx + u * rx * 0.88, 8, 192);
    const y = cy + ry * (0.55 - Math.abs(u) * 0.25);
    const len = Math.min(234 - y, H * lenK * (0.7 + 0.5 * r()));
    return { x, y, len, phase: i * 1.7 + r() * 2 };
  });
  const back = cascades.filter((_, i) => i % 2 === 1);
  const front = cascades.filter((_, i) => i % 2 === 0);
  const strand = `M${100 + wb * 0.35} 239 C${100 - wb * 0.6} ${240 - (240 - trunkTop) * 0.35} ${cx + wb * 0.7} ${240 - (240 - trunkTop) * 0.7} ${cx - wt * 0.2} ${trunkTop + 2}`;
  return {
    top,
    crownCenter: [cx, cy + ry * 0.6],
    trunk: (
      <g>
        {s >= 4 && <Roots wb={wb} pal={pal} />}
        <Trunk pal={pal} d={trunkPath(wb, wt, cx, trunkTop, -t.lean * 14)} branches={branches} />
        {/* второй, перекрученный вокруг ствола побег */}
        {s >= 1 && <path d={strand} stroke={pal.trunkDark} strokeWidth={Math.max(1.5, wb * 0.28)} fill="none" strokeLinecap="round" opacity="0.85" />}
      </g>
    ),
    crown: (
      <g>
        {back.map((c, i) => <Cascade key={`b${i}`} {...c} bead={bead * 0.9} pal={pal} />)}
        <Crown circles={circles} pal={pal} />
        {front.map((c, i) => <Cascade key={`f${i}`} {...c} bead={bead} pal={pal} />)}
        <Twinkles points={scatter(r, cx, cy + ry, rx, ry * 1.6, pick([1, 2, 2, 3, 4], s))} color="#FFFFFF" size={pick([3, 3.5, 4, 4.5, 5], s)} />
      </g>
    ),
  };
}

/** Полумесяц, радиус R */
function Crescent({ x, y, R }: { x: number; y: number; R: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(-20)`}>
      <circle r={R * 2} fill="url(#art-orb)" opacity="0.75" />
      {/* внешняя дуга — полуокружность, внутренняя — пологая дуга большего радиуса: получается серп */}
      <path d={`M0 ${-R} A${R} ${R} 0 0 0 0 ${R} A${R * 1.35} ${R * 1.35} 0 0 1 0 ${-R} Z`} fill="#FFF3B0" />
    </g>
  );
}

/** Светящийся шар в кроне — мягко пульсирует */
function Orb({ x, y, rad, i }: { x: number; y: number; rad: number; i: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.circle
      cx={x} cy={y} r={rad} fill="url(#art-orb)"
      animate={reduce ? { opacity: 0.9 } : { opacity: [0.55, 1, 0.55] }}
      transition={{ duration: 2.6 + (i % 3) * 0.7, repeat: Infinity, delay: i * 0.4, ease: 'easeInOut' }}
    />
  );
}

/** Лунное дерево: серебристый тонкий ствол с кольцами, синяя крона со светящимися шарами и звёздами; вековое — с полумесяцем */
function moon(pal: SpeciesPalette, s: number, t: TreeTraits, r: () => number): FullTreeParts {
  const H = Math.min(232, pick([72, 106, 146, 184, 222], s) * t.heightK);
  const rx = Math.min(92, H * pick([0.32, 0.38, 0.42, 0.45, 0.48], s) * t.widthK);
  const ry = H * 0.36;
  const top = 240 - H;
  const dx = t.lean * H * 0.04;
  const cx = 100 + dx;
  const cy = top + ry;
  const wb = pick([4, 7, 10, 13, 17], s);
  const wt = wb * 0.45;
  const crownBottom = cy + ry * 0.75;
  const circles = ringCircles(r, cx, cy, rx, ry, pick([4, 6, 8, 10, 12], s) + extra(t, s), ry * 0.4, ry * 0.58);
  // ветви закручиваются завитком
  const branches = circles.slice(1)
    .filter(([, y]) => y > cy - ry * 0.1)
    .slice(0, pick([1, 2, 3, 3, 4], s))
    .map(([x, y]) => {
      const sy = crownBottom + (240 - crownBottom) * (0.08 + 0.18 * r());
      const sx = 100 + dx * ((240 - sy) / (240 - cy));
      const curl = (x < sx ? -1 : 1) * 10;
      return { d: `M${sx} ${sy} C${sx + curl} ${sy - 4} ${x - curl} ${y + 12} ${x} ${y}`, w: Math.max(2, wt * 0.6) };
    });
  const rings = Array.from({ length: pick([1, 2, 3, 3, 4], s) }, (_, i) => 240 - (240 - crownBottom) * (0.18 + i * 0.2));
  const orbs = scatter(r, cx, cy, rx * 0.8, ry * 0.8, pick([2, 3, 5, 7, 9], s));
  const orbR = pick([4.5, 5.5, 6.5, 7.5, 8.5], s);
  return {
    top,
    crownCenter: [cx, cy],
    trunk: (
      <g>
        {s >= 4 && <Roots wb={wb} pal={pal} />}
        <Trunk pal={pal} d={trunkPath(wb, wt, cx, cy + ry * 0.3, dx * 0.3)} branches={branches} />
        {rings.map((y, i) => {
          const x = 100 + dx * ((240 - y) / (240 - cy)) * 0.6;
          const w = wb * (0.5 - i * 0.05);
          return <path key={i} d={`M${x - w} ${y} Q${x} ${y + 3} ${x + w} ${y - 1}`} stroke={pal.trunkDark} strokeWidth="1.3" fill="none" strokeLinecap="round" />;
        })}
      </g>
    ),
    crown: (
      <g>
        <Crown circles={circles} pal={pal} />
        {orbs.map(([x, y], i) => <Orb key={i} x={x} y={y} rad={orbR * (0.8 + 0.4 * ((i * 37) % 10) / 10)} i={i} />)}
        {s === 4 && <Crescent x={cx + rx * 0.18} y={top + ry * 0.55} R={ry * 0.2} />}
        <Twinkles points={scatter(r, cx, cy, rx * 1.1, ry * 1.05, pick([2, 3, 5, 7, 9], s))} color={pal.accentLight ?? '#FFFFFF'} size={pick([3, 3.5, 4, 4.5, 5], s)} />
      </g>
    ),
  };
}
