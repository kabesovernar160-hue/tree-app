import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { useEffect } from 'react';
import { CoinIcon } from './icons';

/** Пилюля с монетами; число «докручивается» при изменении */
export function CoinCounter({ value }: { value: number }) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => Math.round(v).toLocaleString('ru-RU'));
  useEffect(() => {
    const c = animate(mv, value, { duration: 0.8, ease: 'easeOut' });
    return c.stop;
  }, [mv, value]);
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px 6px 8px', borderRadius: 999,
      background: 'var(--surface)', boxShadow: 'var(--shadow)', fontWeight: 800, fontSize: 17,
    }}>
      <CoinIcon size={24} />
      <motion.span>{text}</motion.span>
    </div>
  );
}
