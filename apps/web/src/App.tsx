import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useState } from 'react';
import { ParkHud } from './screens/park/ParkHud';
import { ParkScreen } from './screens/park/ParkScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { QuestsScreen } from './screens/quests/QuestsScreen';
import { ShopScreen } from './screens/shop/ShopScreen';
import { TreeScreen } from './screens/tree/TreeScreen';
import { Header } from './shell/Header';
import { TAB_ORDER, TAB_TITLES, type NavState, type Tab } from './shell/nav';
import css from './shell/Shell.module.css';
import { TabBar } from './shell/TabBar';
import { useStore } from './store';
import { Button } from './ui/Button';
import { ToastHost } from './ui/Toast';

export function App() {
  const { me, error, refresh, park } = useStore();
  const [nav, setNav] = useState<NavState>({ tab: 'park', treeId: null });
  const [dir, setDir] = useState(1);

  const openTree = useCallback((id: number) => setNav((n) => ({ ...n, treeId: id })), []);
  const closeTree = useCallback(() => setNav((n) => ({ ...n, treeId: null })), []);
  const setTab = useCallback((tab: Tab) => {
    setNav((n) => {
      setDir(TAB_ORDER.indexOf(tab) > TAB_ORDER.indexOf(n.tab) ? 1 : -1);
      return { tab, treeId: null };
    });
  }, []);

  // Что можно забрать: подарок дня + выполненные, но не полученные задания
  const claimable = me ? (me.daily.available ? 1 : 0) + me.quests.filter((q) => q.done && !q.claimed).length : 0;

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
          {nav.tab === 'quests' && <QuestsScreen />}
          {nav.tab === 'shop' && <ShopScreen />}
          {nav.tab === 'profile' && <ProfileScreen onOpenTree={openTree} />}
        </motion.div>
      </AnimatePresence>

      <Header
        title={TAB_TITLES[nav.tab]}
        coins={me?.coins ?? null}
        solid={nav.tab !== 'park'}
        left={nav.tab === 'park' ? <ParkHud onGift={() => setTab('quests')} claimable={claimable} /> : undefined}
      />
      <TabBar active={nav.tab} onChange={setTab} badges={{ quests: claimable }} />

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
      <ToastHost />
    </div>
  );
}
