/** Живность сцены: бабочки днём, светлячки ночью. Только transform/opacity. */
import { motion, useReducedMotion } from 'framer-motion';
import type { TimeOfDay } from '../hooks/useTimeOfDay';

interface Area { left: number; top: number; width: number; height: number }

export function Critters({ tod, area }: { tod: TimeOfDay; area: Area }) {
  const reduce = useReducedMotion();
  if (reduce || area.width === 0) return null;
  return tod === 'night' || tod === 'evening' ? <Fireflies area={area} dim={tod === 'evening'} /> : <Butterflies area={area} />;
}

const BUTTERFLIES = [
  { c: '#FFB3C8', path: [[0.1, 0.5], [0.3, 0.2], [0.55, 0.4], [0.4, 0.75], [0.15, 0.6]], dur: 16 },
  { c: '#FFD166', path: [[0.85, 0.3], [0.65, 0.55], [0.8, 0.8], [0.95, 0.5], [0.7, 0.15]], dur: 19 },
  { c: '#A9D8FF', path: [[0.5, 0.85], [0.6, 0.6], [0.35, 0.45], [0.55, 0.15], [0.45, 0.6]], dur: 22 },
];

function Butterflies({ area }: { area: Area }) {
  return (
    <>
      {BUTTERFLIES.map((b, i) => {
        const xs = [...b.path, b.path[0]].map(([x]) => area.left + x * area.width);
        const ys = [...b.path, b.path[0]].map(([, y]) => area.top + y * area.height);
        return (
          <motion.div key={i} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 15 }}
            initial={{ x: xs[0], y: ys[0] }} animate={{ x: xs, y: ys }}
            transition={{ duration: b.dur, repeat: Infinity, ease: 'easeInOut' }}>
            <Butterfly color={b.c} delay={i * 0.13} />
          </motion.div>
        );
      })}
    </>
  );
}

function Butterfly({ color, delay }: { color: string; delay: number }) {
  return (
    <svg width="22" height="18" viewBox="0 0 22 18" style={{ overflow: 'visible' }} aria-hidden>
      <motion.g animate={{ scaleX: [1, 0.25, 1] }} transition={{ duration: 0.32, repeat: Infinity, delay }} style={{ transformOrigin: '11px 9px' }}>
        <path d="M11 9 C6 0 0 2 2 8 C0 13 6 15 11 10 Z" fill={color} />
        <path d="M11 9 C16 0 22 2 20 8 C22 13 16 15 11 10 Z" fill={color} />
        <circle cx="5.5" cy="6.5" r="1.6" fill="#fff" opacity=".7" />
        <circle cx="16.5" cy="6.5" r="1.6" fill="#fff" opacity=".7" />
      </motion.g>
      <rect x="10.2" y="5" width="1.6" height="9" rx="0.8" fill="#4A3A30" />
    </svg>
  );
}

function Fireflies({ area, dim }: { area: Area; dim: boolean }) {
  const flies = Array.from({ length: dim ? 6 : 14 }, (_, i) => ({
    x: ((i * 37) % 97) / 100,
    y: ((i * 53) % 89) / 100,
    dx: ((i % 5) - 2) * 14,
    dy: ((i % 3) - 1) * 18 - 10,
    d: 3 + (i % 4),
    delay: (i % 7) * 0.5,
  }));
  return (
    <>
      {flies.map((f, i) => (
        <motion.div key={i}
          style={{
            position: 'absolute', left: area.left + f.x * area.width, top: area.top + f.y * area.height,
            width: 5, height: 5, borderRadius: '50%', background: '#FFF3A0', pointerEvents: 'none', zIndex: 15,
            boxShadow: '0 0 8px 3px rgba(255,236,120,.65)',
          }}
          animate={{ x: [0, f.dx, 0], y: [0, f.dy, 0], opacity: [0, 1, 0.3, 1, 0] }}
          transition={{ duration: f.d, repeat: Infinity, delay: f.delay, ease: 'easeInOut' }}
        />
      ))}
    </>
  );
}
