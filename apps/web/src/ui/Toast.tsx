/**
 * Всплывающие сообщения и «салют» монет. Вызываются из любого места: toast('...'), rewardPop(25).
 * <ToastHost /> стоит один раз в App.
 */
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { CoinIcon } from './icons';

type Item = { id: number; kind: 'toast'; text: string; tone: 'info' | 'error' | 'success' } | { id: number; kind: 'reward'; amount: number; text?: string };
type Listener = (i: Item) => void;

let listener: Listener | null = null;
let seq = 1;

export function toast(text: string, tone: 'info' | 'error' | 'success' = 'info') {
  listener?.({ id: seq++, kind: 'toast', text, tone });
}

/** Большое «+N» с разлетающимися монетками по центру экрана */
export function rewardPop(amount: number, text?: string) {
  listener?.({ id: seq++, kind: 'reward', amount, text });
}

export function ToastHost() {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => {
    listener = (i) => {
      setItems((x) => [...x.filter((y) => y.kind !== i.kind), i]);
      setTimeout(() => setItems((x) => x.filter((y) => y.id !== i.id)), i.kind === 'reward' ? 1900 : 2600);
    };
    return () => { listener = null; };
  }, []);
  const t = items.find((i) => i.kind === 'toast');
  const r = items.find((i) => i.kind === 'reward');

  return (
    <>
      <AnimatePresence>
        {t && t.kind === 'toast' && (
          <motion.div key={t.id}
            initial={{ y: -40, opacity: 0, x: '-50%' }} animate={{ y: 0, opacity: 1, x: '-50%' }} exit={{ y: -40, opacity: 0, x: '-50%' }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            style={{
              position: 'fixed', zIndex: 90, top: 'calc(12px + var(--safe-top))', left: '50%', width: 'max-content', maxWidth: 'calc(100vw - 32px)',
              padding: '12px 18px', borderRadius: 18, fontWeight: 800, fontSize: 15, textAlign: 'center',
              boxShadow: 'var(--shadow-strong)',
              background: t.tone === 'error' ? 'var(--danger)' : t.tone === 'success' ? 'var(--primary)' : 'var(--text)',
              color: t.tone === 'info' ? 'var(--bg)' : '#fff',
            }}>
            {t.text}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {r && r.kind === 'reward' && (
          <motion.div key={r.id} initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
            style={{ position: 'fixed', inset: 0, zIndex: 95, pointerEvents: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * Math.PI * 2;
              const d = 90 + (i % 3) * 30;
              return (
                <motion.div key={i} style={{ position: 'absolute' }}
                  initial={{ x: 0, y: 0, scale: 0.3, opacity: 1 }}
                  animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d - 40, scale: [0.3, 1.1, 0.8], opacity: [1, 1, 0], rotate: (i % 2 ? 1 : -1) * 200 }}
                  transition={{ duration: 1.2, ease: 'easeOut' }}>
                  <CoinIcon size={30} />
                </motion.div>
              );
            })}
            <motion.div
              initial={{ scale: 0.4, y: 20, opacity: 0 }} animate={{ scale: [0.4, 1.15, 1], y: 0, opacity: 1 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '14px 26px', borderRadius: 26,
                background: 'var(--surface)', boxShadow: 'var(--shadow-strong)',
              }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 36, fontWeight: 900, color: 'var(--coin-dark)' }}>
                <CoinIcon size={40} /> +{r.amount}
              </div>
              {r.text && <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-muted)', marginTop: 2 }}>{r.text}</div>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
