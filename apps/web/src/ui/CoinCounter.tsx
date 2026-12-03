import { animate, AnimatePresence, motion, useMotionValue, useTransform } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { CoinIcon } from './icons';

/** Пилюля с монетами; число «докручивается», при начислении всплывает «+N» */
export function CoinCounter({ value }: { value: number }) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => Math.round(v).toLocaleString('ru-RU'));
  const prev = useRef(value);
  const [pops, setPops] = useState<{ id: number; delta: number }[]>([]);

  useEffect(() => {
    const delta = value - prev.current;
    prev.current = value;
    if (delta !== 0) setPops((p) => [...p.slice(-2), { id: Date.now(), delta }]);
    const c = animate(mv, value, { duration: 0.8, ease: 'easeOut' });
    return c.stop;
  }, [mv, value]);

  return (
    <div style={{ position: 'relative' }}>
      <motion.div
        key={pops.at(-1)?.id ?? 0}
        animate={pops.length ? { scale: [1, 1.12, 1] } : undefined}
        transition={{ duration: 0.4 }}
        style={{
          display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px 6px 8px', borderRadius: 999,
          background: 'var(--surface)', boxShadow: 'var(--shadow)', fontWeight: 800, fontSize: 17,
        }}>
        <CoinIcon size={24} />
        <motion.span>{text}</motion.span>
      </motion.div>
      <AnimatePresence>
        {pops.map((p) => (
          <motion.div key={p.id}
            initial={{ opacity: 0, y: 4 }} animate={{ opacity: [0, 1, 1, 0], y: 34 }} exit={{ opacity: 0 }}
            transition={{ duration: 1.6, ease: 'easeOut' }}
            onAnimationComplete={() => setPops((x) => x.filter((y) => y.id !== p.id))}
            style={{
              position: 'absolute', right: 8, top: 14, fontWeight: 900, fontSize: 15, pointerEvents: 'none',
              color: p.delta > 0 ? 'var(--coin-dark)' : 'var(--danger)', textShadow: '0 1px 0 var(--surface)',
            }}>
            {p.delta > 0 ? `+${p.delta}` : p.delta}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
