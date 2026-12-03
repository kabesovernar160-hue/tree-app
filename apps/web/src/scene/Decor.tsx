/**
 * Декор сада (SVG). Один рисунок — и для сцены парка, и для витрины магазина.
 * Каждый предмет стоит «на земле»: нижний центр viewBox — точка опоры.
 */
import { motion } from 'framer-motion';
import type { DecorId } from '@tree/shared';

/** Размер viewBox каждого предмета (ширина, высота) */
export const DECOR_BOX: Record<DecorId, [number, number]> = {
  flowers: [100, 56],
  mushrooms: [80, 56],
  fence: [120, 60],
  lantern: [44, 120],
  bench: [110, 66],
  birdhouse: [56, 120],
  pond: [170, 70],
};

interface Props {
  id: DecorId;
  /** Ширина в px (высота — по пропорции viewBox) */
  width: number;
  /** Вечер/ночь: фонарь горит */
  lit?: boolean;
  style?: React.CSSProperties;
}

export function DecorArt({ id, width, lit = false, style }: Props) {
  const [w, h] = DECOR_BOX[id];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={width} height={(width * h) / w} style={{ display: 'block', overflow: 'visible', ...style }} aria-hidden>
      {ART[id](lit)}
    </svg>
  );
}

const shadow = (cx: number, cy: number, rx: number) => <ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.18} fill="rgba(30,50,10,.22)" />;

const ART: Record<DecorId, (lit: boolean) => React.ReactNode> = {
  flowers: () => (
    <g>
      {shadow(50, 52, 46)}
      <path d="M8 52 Q50 26 92 52 Z" fill="#8A5A3A" />
      <path d="M14 51 Q50 32 86 51 Z" fill="#A86F48" />
      {[[22, 40, -20], [36, 34, 10], [52, 30, -8], [66, 35, 16], [80, 42, -14], [44, 42, 0], [60, 44, 0]].map(([x, y, r], i) => (
        <g key={`l${i}`} transform={`rotate(${r} ${x} ${y + 10})`}>
          <path d={`M${x} ${y + 12} q-7 -6 -2 -14 q6 6 2 14Z`} fill="#4E9A3C" />
          <path d={`M${x} ${y + 12} q7 -5 3 -13 q-6 5 -3 13Z`} fill="#6DBB52" />
        </g>
      ))}
      {[[24, 30, '#FF7A8A'], [38, 22, '#FFD166'], [54, 18, '#C3A6FF'], [68, 24, '#FF9F43'], [80, 32, '#FF7A8A'], [46, 32, '#FFFFFF'], [62, 34, '#FFD166']].map(([x, y, c], i) => (
        <g key={`f${i}`} transform={`translate(${x} ${y})`}>
          <path d="M0 4 L0 14" stroke="#4E9A3C" strokeWidth="2" />
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-3.6" rx="3" ry="4" fill={c as string} transform={`rotate(${a})`} />)}
          <circle r="2.4" fill={c === '#FFD166' ? '#FF9F43' : '#FFD166'} />
        </g>
      ))}
    </g>
  ),

  mushrooms: () => (
    <g>
      {shadow(40, 52, 34)}
      {[[22, 52, 0.8], [54, 52, 1], [38, 54, 0.62]].map(([x, y, k], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
          <path d="M-6 0 Q-7 -18 -4 -24 L4 -24 Q7 -18 6 0 Z" fill="#F6E9D7" />
          <path d="M2 -24 Q5 -14 5 0 L6 0 Q7 -18 4 -24 Z" fill="#E0CDB4" />
          <path d="M-20 -22 Q-20 -46 0 -46 Q20 -46 20 -22 Q0 -16 -20 -22 Z" fill="#E5483B" />
          <path d="M-14 -36 Q-8 -44 2 -44" stroke="#FF8A7A" strokeWidth="3" strokeLinecap="round" fill="none" />
          {[[-10, -30, 3.2], [6, -38, 2.6], [10, -27, 2.2], [-2, -26, 1.8]].map(([cx, cy, r], j) => <circle key={j} cx={cx} cy={cy} r={r} fill="#fff" />)}
        </g>
      ))}
      {[[8, 52], [70, 52]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y} q-2 -8 -5 -11 M${x} ${y} q1 -9 3 -12 M${x} ${y} q3 -6 7 -8`} stroke="#4E9A3C" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      ))}
    </g>
  ),

  fence: () => (
    <g>
      {shadow(60, 57, 56)}
      <rect x="2" y="22" width="116" height="7" rx="3" fill="#C98F5E" />
      <rect x="2" y="40" width="116" height="7" rx="3" fill="#C98F5E" />
      {[8, 30, 52, 74, 96].map((x) => <Picket key={x} x={x} />)}
    </g>
  ),

  lantern: (lit) => (
    <g>
      {lit && (
        <motion.circle cx="22" cy="26" r="30" fill="rgba(255,214,120,.35)"
          animate={{ opacity: [0.7, 1, 0.7], scale: [0.95, 1.05, 0.95] }} transition={{ duration: 2.6, repeat: Infinity }}
          style={{ transformOrigin: '22px 26px' }} />
      )}
      {shadow(22, 117, 16)}
      <rect x="18" y="40" width="8" height="78" rx="3" fill="#4A4F5C" />
      <rect x="12" y="110" width="20" height="8" rx="3" fill="#3A3E49" />
      <path d="M10 14 L22 4 L34 14 Z" fill="#3A3E49" />
      <rect x="12" y="14" width="20" height="24" rx="3" fill={lit ? '#FFE08A' : '#DCEBF2'} stroke="#3A3E49" strokeWidth="3" />
      <path d="M22 14 V38 M12 26 H32" stroke="#3A3E49" strokeWidth="1.6" opacity=".5" />
      <rect x="10" y="37" width="24" height="5" rx="2" fill="#3A3E49" />
      {lit && <circle cx="22" cy="26" r="5" fill="#FFF6CC" />}
    </g>
  ),

  bench: () => (
    <g>
      {shadow(55, 63, 50)}
      <path d="M16 40 L14 62 M94 40 L96 62" stroke="#5E4232" strokeWidth="6" strokeLinecap="round" />
      <path d="M22 24 L20 40 M88 24 L90 40" stroke="#5E4232" strokeWidth="5" strokeLinecap="round" />
      <rect x="10" y="8" width="90" height="9" rx="4" fill="#B8784A" />
      <rect x="10" y="20" width="90" height="9" rx="4" fill="#A86B40" />
      <rect x="4" y="36" width="102" height="10" rx="4" fill="#C98A56" />
      <rect x="4" y="43" width="102" height="4" rx="2" fill="#94603A" />
      <path d="M16 12 H40" stroke="#E0A878" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  ),

  birdhouse: () => (
    <g>
      {shadow(28, 117, 14)}
      <rect x="24" y="52" width="8" height="66" rx="3" fill="#8A5A3A" />
      <rect x="10" y="26" width="36" height="34" rx="4" fill="#7FC3E8" />
      <rect x="10" y="50" width="36" height="10" rx="3" fill="#5FA6CF" />
      <path d="M4 30 L28 8 L52 30 Z" fill="#E5483B" />
      <path d="M4 30 L28 8 L30 10 L8 32 Z" fill="#FF8A7A" />
      <circle cx="28" cy="38" r="6" fill="#2E3A48" />
      <rect x="25" y="48" width="6" height="3" rx="1.5" fill="#8A5A3A" />
      {/* птичка на крыше */}
      <motion.g animate={{ rotate: [0, -8, 0, 0] }} transition={{ duration: 3, repeat: Infinity, times: [0, 0.1, 0.2, 1] }} style={{ transformOrigin: '40px 18px' }}>
        <ellipse cx="40" cy="15" rx="7" ry="5.5" fill="#FFB347" />
        <circle cx="44" cy="11" r="4" fill="#FFB347" />
        <circle cx="45.5" cy="10.5" r="1" fill="#2E3A48" />
        <path d="M48 11 L51 12 L48 13 Z" fill="#E5483B" />
        <path d="M34 15 L29 13 L33 18 Z" fill="#E0962E" />
      </motion.g>
    </g>
  ),

  pond: () => (
    <g>
      <ellipse cx="85" cy="44" rx="82" ry="24" fill="#9C9C8C" />
      <ellipse cx="85" cy="42" rx="78" ry="22" fill="#BDBDAA" />
      {[[14, 40], [30, 26], [60, 20], [100, 19], [134, 24], [156, 36], [150, 54], [120, 62], [80, 64], [40, 60], [18, 52]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="9" ry="6" fill={i % 2 ? '#CFCFBF' : '#B0B0A0'} />
      ))}
      <ellipse cx="85" cy="42" rx="68" ry="17" fill="#4FA9D8" />
      <ellipse cx="85" cy="44" rx="60" ry="13" fill="#3F92C4" />
      <motion.ellipse cx="70" cy="38" rx="22" ry="3" fill="#fff" opacity="0.35"
        animate={{ opacity: [0.2, 0.45, 0.2] }} transition={{ duration: 3, repeat: Infinity }} />
      <path d="M104 46 a8 4 0 1 0 14 -2 l-7 1 Z" fill="#5FAE4A" />
      <path d="M60 48 a7 3.5 0 1 0 12 -2 l-6 1 Z" fill="#6DBB52" />
      <g transform="translate(112 43)">
        {[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx="0" cy="-3" rx="1.8" ry="3" fill="#FFB3C8" transform={`rotate(${a})`} />)}
        <circle r="1.6" fill="#FFD166" />
      </g>
      {[[146, 40], [152, 42], [158, 38]].map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x} ${y} q-1 -18 ${i - 1} -26`} stroke="#4E9A3C" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          {i === 1 && <rect x={x - 2.5} y={y - 26} width="5" height="11" rx="2.5" fill="#8A5A3A" />}
        </g>
      ))}
    </g>
  ),
};

function Picket({ x }: { x: number }) {
  return (
    <g>
      <path d={`M${x} 56 V14 L${x + 8} 4 L${x + 16} 14 V56 Z`} fill="#F2D2A9" />
      <path d={`M${x + 11} 56 V12 L${x + 16} 14 V56 Z`} fill="#DDB58A" />
    </g>
  );
}

/** Длинный забор во всю ширину сцены */
export function FenceRow({ width, height = 34 }: { width: number; height?: number }) {
  const k = height / 60;
  const step = 22 * k;
  const n = Math.ceil(width / step) + 1;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: 'block', overflow: 'visible' }} aria-hidden>
      <rect x="0" y={22 * k} width={width} height={7 * k} rx={3 * k} fill="#C98F5E" />
      <rect x="0" y={40 * k} width={width} height={7 * k} rx={3 * k} fill="#C98F5E" />
      {Array.from({ length: n }, (_, i) => (
        <g key={i} transform={`translate(${i * step - 4 * k} 0) scale(${k})`}><Picket x={0} /></g>
      ))}
    </svg>
  );
}
