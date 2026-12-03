import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useState } from 'react';
import { ParkScreen } from './screens/park/ParkScreen';
import { TreeScreen } from './screens/tree/TreeScreen';
import { Header } from './shell/Header';
import { TAB_TITLES, type NavState, type Tab } from './shell/nav';
import css from './shell/Shell.module.css';
import { TabBar } from './shell/TabBar';
import { useStore } from './store';
import { Button } from './ui/Button';

function Soon({ title }: { title: string }) {
  return <div style={{ padding: '120px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>{title} — скоро</div>;
}

const ORDER: Tab[] = ['park', 'shop', 'profile'];

export function App() {
  const { me, error, refresh, park } = useStore();
  const [nav, setNav] = useState<NavState>({ tab: 'park', treeId: null });
  const [dir, setDir] = useState(1);

  const openTree = useCallback((id: number) => setNav((n) => ({ ...n, treeId: id })), []);
  const closeTree = useCallback(() => setNav((n) => ({ ...n, treeId: null })), []);
  const setTab = (tab: Tab) => {
    setDir(ORDER.indexOf(tab) > ORDER.indexOf(nav.tab) ? 1 : -1);
    setNav({ tab, treeId: null });
  };

  if (error && !park) {
    return (
      <div className={css.app} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32, textAlign: 'center', gap: 16 }}>
        <div style={{ fontSize: 56 }}>🥀</div>
        <h2 style={{ fontSize: 22, fontWeight: 900 }}>{error}</h2>
        <Button onClick={refresh}>Повторить</Button>
      </div>
    );
  }

  return (
    <div className={css.app}>
      <AnimatePresence initial={false} custom={dir} mode="popLayout">
        <motion.div
          key={nav.tab}
          className={css.screen}
          custom={dir}
          initial={{ opacity: 0, x: dir * 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: dir * -40 }}
          transition={{ duration: 0.28, ease: [0.3, 0.7, 0.3, 1] }}
        >
          {nav.tab === 'park' && <ParkScreen onOpenTree={openTree} />}
          {nav.tab === 'shop' && <Soon title="Магазин" />}
          {nav.tab === 'profile' && <Soon title="Профиль" />}
        </motion.div>
      </AnimatePresence>

      <Header title={TAB_TITLES[nav.tab]} coins={me?.coins ?? null} />
      <TabBar active={nav.tab} onChange={setTab} />

      <AnimatePresence>
        {nav.treeId !== null && (
          <motion.div
            key="tree"
            className={css.overlayScreen}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 40 }}
          >
            <TreeScreen treeId={nav.treeId} onClose={closeTree} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
