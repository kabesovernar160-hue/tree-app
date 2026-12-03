import { motion, AnimatePresence } from 'framer-motion';
import { CoinCounter } from '../ui/CoinCounter';
import css from './Shell.module.css';

export function Header({ title, coins }: { title: string; coins: number | null }) {
  return (
    <header className={css.header}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={title} className={css.titlePill}
          initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.18 }}>
          {title}
        </motion.div>
      </AnimatePresence>
      {coins !== null && <CoinCounter value={coins} />}
    </header>
  );
}
