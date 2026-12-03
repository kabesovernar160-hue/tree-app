import { AnimatePresence, motion } from 'framer-motion';
import type { ComponentType } from 'react';
import { haptic } from '../telegram';
import { ParkIcon, ProfileIcon, QuestIcon, ShopIcon } from '../ui/icons';
import type { Tab } from './nav';
import css from './Shell.module.css';

const TABS: { id: Tab; label: string; Icon: ComponentType<{ size?: number }> }[] = [
  { id: 'park', label: 'Сад', Icon: ParkIcon },
  { id: 'quests', label: 'Задания', Icon: QuestIcon },
  { id: 'shop', label: 'Лавка', Icon: ShopIcon },
  { id: 'profile', label: 'Профиль', Icon: ProfileIcon },
];

export function TabBar({ active, onChange, badges }: { active: Tab; onChange: (t: Tab) => void; badges: Partial<Record<Tab, number>> }) {
  return (
    <nav className={css.tabbar}>
      {TABS.map(({ id, label, Icon }) => {
        const on = id === active;
        const badge = badges[id] ?? 0;
        return (
          <button key={id} className={css.tab} data-active={on} aria-label={label}
            onClick={() => { if (!on) { haptic.select(); onChange(id); } }}>
            {on && <motion.div layoutId="tab-pill" className={css.tabPill} transition={{ type: 'spring', stiffness: 500, damping: 35 }} />}
            <motion.span
              key={on ? `${id}-on` : id}
              className={css.tabIcon}
              initial={on ? { y: 0, scale: 1 } : false}
              animate={on ? { y: [0, -7, 0], scale: [1, 1.18, 1], rotate: [0, -8, 0] } : { y: 0, scale: 1 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
            >
              <Icon size={25} />
              <AnimatePresence>
                {badge > 0 && (
                  <motion.b className={css.badge} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 18 }}>
                    {badge}
                  </motion.b>
                )}
              </AnimatePresence>
            </motion.span>
            <span className={css.tabLabel}>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
