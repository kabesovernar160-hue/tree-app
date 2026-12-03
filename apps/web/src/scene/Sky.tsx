import { AnimatePresence, motion } from 'framer-motion';
import { useMemo } from 'react';
import type { TimeOfDay } from '../hooks/useTimeOfDay';
import { SCENE } from './palette';

/** Небо: градиент по времени суток, солнце/луна, облака, звёзды. Заполняет родителя. */
export function Sky({ tod, compact = false }: { tod: TimeOfDay; compact?: boolean }) {
  const p = SCENE[tod];
  const stars = useMemo(
    () => Array.from({ length: 34 }, (_, i) => ({ x: (i * 37.7) % 100, y: (i * 23.3) % 55, r: 0.6 + ((i * 7) % 3) * 0.45, d: (i % 5) * 0.6 })),
    [],
  );
  const body = {
    morning: { x: '18%', y: '30%', size: 64, color: '#FFE08A', glow: 'rgba(255,214,120,.55)' },
    day: { x: '78%', y: '14%', size: 70, color: '#FFE36E', glow: 'rgba(255,230,120,.6)' },
    evening: { x: '72%', y: '36%', size: 84, color: '#FF9E5E', glow: 'rgba(255,140,90,.55)' },
    night: { x: '76%', y: '14%', size: 54, color: '#F4F1DE', glow: 'rgba(220,230,255,.35)' },
  }[tod];

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} aria-hidden>
      <AnimatePresence initial={false}>
        <motion.div key={tod} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.5 }}
          style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${p.sky[0]} 0%, ${p.sky[1]} 55%, ${p.sky[2]} 100%)` }} />
      </AnimatePresence>

      {tod === 'night' && stars.map((s, i) => (
        <motion.div key={i}
          animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 2.4 + (i % 4) * 0.5, repeat: Infinity, delay: s.d }}
          style={{ position: 'absolute', left: `${s.x}%`, top: `${s.y}%`, width: s.r * 2, height: s.r * 2, borderRadius: '50%', background: '#fff' }} />
      ))}

      {/* солнце / луна */}
      <motion.div
        key={`body-${tod}`}
        initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.2 }}
        style={{
          position: 'absolute', left: body.x, top: compact ? `calc(${body.y} * .6)` : body.y, width: body.size, height: body.size,
          marginLeft: -body.size / 2, borderRadius: '50%', background: body.color,
          boxShadow: `0 0 0 14px ${body.glow.replace(/[\d.]+\)$/, '0.25)')}, 0 0 60px 20px ${body.glow}`,
        }}
      >
        {tod === 'night' && (
          <>
            <div style={{ position: 'absolute', left: '22%', top: '30%', width: 10, height: 10, borderRadius: '50%', background: '#DAD6C0' }} />
            <div style={{ position: 'absolute', left: '55%', top: '55%', width: 7, height: 7, borderRadius: '50%', background: '#DAD6C0' }} />
          </>
        )}
      </motion.div>

      {/* облака */}
      {[{ top: '10%', w: 120, dur: 70, delay: -10, o: 0.95 }, { top: '24%', w: 90, dur: 95, delay: -50, o: 0.8 }, { top: '6%', w: 70, dur: 120, delay: -90, o: 0.7 }].map((c, i) => (
        <motion.div key={i}
          initial={{ x: '-30vw' }} animate={{ x: '110vw' }}
          transition={{ duration: c.dur, repeat: Infinity, ease: 'linear', delay: c.delay }}
          style={{ position: 'absolute', top: compact ? `calc(${c.top} * .7)` : c.top, left: 0, opacity: tod === 'night' ? c.o * 0.5 : c.o }}>
          <Cloud width={c.w} color={p.cloud} />
        </motion.div>
      ))}
    </div>
  );
}

function Cloud({ width, color }: { width: number; color: string }) {
  return (
    <svg width={width} height={width * 0.45} viewBox="0 0 100 45">
      <path d="M14 42c-7 0-12-5-12-11s5-11 12-11c1-9 9-16 19-16 8 0 15 5 18 12 2-1 5-2 8-2 9 0 16 6 17 14 8 0 14 6 14 14H14Z" fill={color} />
    </svg>
  );
}
