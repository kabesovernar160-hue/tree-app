import { motion } from 'framer-motion';

/** Толстая скруглённая шкала с бликом. value 0..1 */
export function ProgressBar({ value, color = 'var(--primary)', track = 'var(--surface-2)', height = 14 }: {
  value: number; color?: string; track?: string; height?: number;
}) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div style={{ height, borderRadius: height, background: track, overflow: 'hidden', position: 'relative' }}>
      <motion.div
        initial={false}
        animate={{ width: `${Math.max(v * 100, v > 0 ? 6 : 0)}%` }}
        transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        style={{ height: '100%', borderRadius: height, background: color, position: 'relative' }}
      >
        <div style={{ position: 'absolute', left: 6, right: 6, top: 3, height: Math.max(3, height / 4), borderRadius: 4, background: 'rgba(255,255,255,.35)' }} />
      </motion.div>
    </div>
  );
}
