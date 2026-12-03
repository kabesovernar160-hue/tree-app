/**
 * SVG-рисунки видов. Система координат: viewBox 0 0 200 240, основание ствола — (100, 240).
 * Стадии 2–4 — один и тот же «взрослый» рисунок в разном масштабе + детали по стадиям
 * (цветы, яблоки, лепестки). Стадии 0–1 нарисованы отдельно.
 */
import type { ReactNode } from 'react';
import type { SpeciesId } from '@tree/shared';
import { sproutFor, type SpeciesPalette } from './palette';

type Circle = readonly [x: number, y: number, r: number];

/** Пушистая крона: тёмный слой, основной (чуть выше и меньше), блики */
function Cluster({ circles, highlights, pal }: { circles: Circle[]; highlights: Circle[]; pal: SpeciesPalette }) {
  return (
    <g>
      {circles.map(([x, y, r], i) => <circle key={`d${i}`} cx={x} cy={y} r={r} fill={pal.dark} />)}
      {circles.map(([x, y, r], i) => <circle key={`m${i}`} cx={x - 2} cy={y - 5} r={r - 5} fill={pal.main} />)}
      {highlights.map(([x, y, r], i) => <circle key={`h${i}`} cx={x} cy={y} r={r} fill={pal.light} opacity={0.75} />)}
    </g>
  );
}

function Trunk({ d, pal, branches = [] }: { d: string; pal: SpeciesPalette; branches?: string[] }) {
  return (
    <g>
      {branches.map((b, i) => (
        <path key={i} d={b} stroke={pal.trunk} strokeWidth={8} strokeLinecap="round" fill="none" />
      ))}
      <path d={d} fill={pal.trunk} />
      {/* теневая сторона ствола */}
      <path d={d} fill={pal.trunkDark} clipPath="url(#trunk-shade)" opacity={0.55} />
    </g>
  );
}

/** Общие defs: правая половина для тени ствола */
export function ArtDefs() {
  return (
    <defs>
      <clipPath id="trunk-shade">
        <rect x="102" y="0" width="100" height="240" />
      </clipPath>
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
    case 'apple': // яблочное семечко
      return (
        <g>
          <path d="M100 214 Q112 226 100 238 Q88 226 100 214 Z" fill="#5A3523" />
          <ellipse cx="97" cy="226" rx="2.5" ry="5" fill="#8A5A3E" />
        </g>
      );
  }
}

// ---------- Стадия 1: росток ----------

export function Sprout({ species, pal, droop }: { species: SpeciesId; pal: SpeciesPalette; droop: number }) {
  const g = sproutFor(droop);
  const stem = species === 'sakura' ? '#7A5A4A' : g.dark;
  const leaf = species === 'spruce' ? pal.main : g.main;
  const leafLight = species === 'spruce' ? pal.light : g.light;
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

// ---------- Стадии 2–4: взрослое дерево ----------

export interface FullTreeParts {
  trunk: ReactNode;
  crown: ReactNode;
  /** Центр кроны в координатах полного рисунка — для искр роста */
  crownCenter: [number, number];
}

function Flowers({ points }: { points: [number, number][] }) {
  return (
    <g>
      {points.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse key={r} cx="0" cy="-4" rx="3" ry="4" fill="#FFFFFF" transform={`rotate(${r})`} />
          ))}
          <circle r="2.2" fill="#FFD166" />
        </g>
      ))}
    </g>
  );
}

function Apples({ points }: { points: [number, number][] }) {
  return (
    <g>
      {points.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d="M0 -8 Q1 -12 3 -13" stroke="#6B4429" strokeWidth="2" fill="none" strokeLinecap="round" />
          <circle r="8" fill="#E5483B" />
          <circle cx="-3" cy="-3" r="2.6" fill="#FF8A7A" />
        </g>
      ))}
    </g>
  );
}

export function fullTree(species: SpeciesId, pal: SpeciesPalette, stage: number): FullTreeParts {
  switch (species) {
    case 'oak':
      return {
        crownCenter: [100, 90],
        trunk: (
          <Trunk pal={pal}
            d="M82 240 Q92 232 91 205 Q90 175 93 150 L107 150 Q110 175 109 205 Q108 232 118 240 Z"
            branches={['M98 172 Q84 160 68 140', 'M102 165 Q118 150 132 134']} />
        ),
        crown: (
          <Cluster pal={pal}
            circles={[[100, 108, 50], [56, 118, 36], [144, 116, 38], [70, 74, 38], [130, 70, 40], [100, 52, 38]]}
            highlights={[[78, 56, 13], [114, 42, 10], [50, 100, 10], [138, 86, 8]]} />
        ),
      };
    case 'sakura':
      return {
        crownCenter: [100, 100],
        trunk: (
          <Trunk pal={pal}
            d="M86 240 Q94 226 90 206 Q86 184 96 164 L106 164 Q114 186 108 206 Q106 226 114 240 Z"
            branches={['M96 172 Q78 150 58 128', 'M104 168 Q124 148 146 126', 'M100 166 Q98 130 102 104']} />
        ),
        crown: (
          <g>
            <Cluster pal={pal}
              circles={[[56, 116, 32], [144, 114, 34], [100, 92, 42], [72, 80, 32], [130, 76, 32], [100, 122, 26]]}
              highlights={[[76, 66, 10], [112, 60, 12], [52, 104, 8], [146, 98, 9], [96, 84, 7]]} />
            {/* розовые «цветочки»-точки */}
            {[[64, 104], [88, 70], [120, 92], [140, 72], [104, 114], [76, 128], [132, 120]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="3" fill="#FFFFFF" opacity="0.85" />
            ))}
          </g>
        ),
      };
    case 'spruce': {
      const tiers: [top: number, bottom: number, w: number][] = [
        [118, 214, 80], [78, 172, 66], [42, 130, 52], [8, 90, 36],
      ];
      return {
        crownCenter: [100, 110],
        trunk: <Trunk pal={pal} d="M91 240 L93 200 L107 200 L109 240 Z" />,
        crown: (
          <g>
            {tiers.map(([t, b, w], i) => (
              <g key={i}>
                <path d={`M${100 - w} ${b} Q100 ${b + 14} ${100 + w} ${b} L106 ${t + 6} Q100 ${t - 2} 94 ${t + 6} Z`} fill={pal.dark} />
                <path d={`M${100 - w + 8} ${b - 6} Q100 ${b + 4} ${100 + w - 8} ${b - 6} L105 ${t + 10} Q100 ${t + 4} 95 ${t + 10} Z`} fill={pal.main} />
                <path d={`M${100 - w + 14} ${b - 9} Q${92 - w / 4} ${b - 4} 98 ${t + 14} Z`} fill={pal.light} opacity="0.55" />
              </g>
            ))}
          </g>
        ),
      };
    }
    case 'apple':
      return {
        crownCenter: [100, 96],
        trunk: (
          <Trunk pal={pal}
            d="M86 240 Q93 230 92 205 Q91 180 94 158 L106 158 Q109 180 108 205 Q107 230 114 240 Z"
            branches={['M98 176 Q84 164 72 148', 'M102 170 Q116 158 128 146']} />
        ),
        crown: (
          <g>
            <Cluster pal={pal}
              circles={[[100, 100, 58], [54, 116, 32], [146, 114, 32], [78, 64, 32], [124, 62, 34]]}
              highlights={[[80, 52, 12], [118, 44, 10], [56, 100, 9], [140, 92, 8]]} />
            {stage === 3 && <Flowers points={[[70, 88], [100, 66], [132, 84], [86, 118], [120, 120], [150, 108], [56, 112]]} />}
            {stage >= 4 && <Apples points={[[72, 96], [104, 76], [134, 98], [92, 128], [124, 130], [56, 122]]} />}
          </g>
        ),
      };
  }
}

/** Масштаб взрослого рисунка для стадий 2–4 */
export const STAGE_SCALE: Record<number, number> = { 2: 0.46, 3: 0.72, 4: 1 };
