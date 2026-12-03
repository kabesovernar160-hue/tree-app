import { AnimatePresence, motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { CoinCounter } from '../ui/CoinCounter';
import css from './Shell.module.css';

/** Шапка: слева заголовок (или свой контент, например кнопки сада), справа монеты */
export function Header({ title, coins, solid = false, left }: { title: string; coins: number | null; solid?: boolean; left?: ReactNode }) {
  return (
    <header className={css.header} data-solid={solid}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={left ? 'custom' : title} className={css.headerLeft}
          initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.18 }}>
          {left ?? <div className={css.titlePill}>{title}</div>}
        </motion.div>
      </AnimatePresence>
      {coins !== null && <CoinCounter value={coins} />}
    </header>
  );
}
