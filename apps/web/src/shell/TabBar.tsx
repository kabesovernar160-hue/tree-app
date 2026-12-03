import { motion } from 'framer-motion';
import type { ComponentType } from 'react';
import { haptic } from '../telegram';
import { ParkIcon, ProfileIcon, ShopIcon } from '../ui/icons';
import type { Tab } from './nav';
import css from './Shell.module.css';

const TABS: { id: Tab; label: string; Icon: ComponentType<{ size?: number }> }[] = [
  { id: 'park', label: 'Парк', Icon: ParkIcon },
  { id: 'shop', label: 'Магазин', Icon: ShopIcon },
  { id: 'profile', label: 'Профиль', Icon: ProfileIcon },
];

export function TabBar({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav className={css.tabbar}>
      {TABS.map(({ id, label, Icon }) => {
        const on = id === active;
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
              <Icon size={26} />
            </motion.span>
            <span className={css.tabLabel}>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
