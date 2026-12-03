/** Кнопки сада в шапке: подарок/задания (с бейджем) и «Полить все» */
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { errorText, useStore } from '../../store';
import { haptic } from '../../telegram';
import { DropIcon, GiftIcon } from '../../ui/icons';
import { toast } from '../../ui/Toast';
import css from './ParkHud.module.css';

export function ParkHud({ onGift, claimable }: { onGift: () => void; claimable: number }) {
  const { park, water } = useStore();
  const [busy, setBusy] = useState(false);
  const ready = park?.trees.filter((t) => t.canWater) ?? [];

  const waterAll = async () => {
    if (busy || !ready.length) return;
    setBusy(true);
    haptic.medium();
    let ok = 0;
    const grown: string[] = [];
    for (const t of ready) {
      try {
        const r = await water(t.id);
        ok++;
        if (r.stageUp) grown.push(t.name);
        haptic.tap();
      } catch (e) {
        toast(errorText(e), 'error');
      }
    }
    setBusy(false);
    if (ok) {
      haptic.success();
      toast(grown.length ? `🌱 ${grown.join(', ')} ${grown.length > 1 ? 'подросли' : 'подрос(ла)'}!` : `💧 Полито деревьев: ${ok}`, 'success');
    }
  };

  return (
    <div className={css.hud}>
      <motion.button className={css.gift} onClick={() => { haptic.tap(); onGift(); }} whileTap={{ scale: 0.9 }} aria-label="Подарки и задания"
        animate={claimable ? { rotate: [0, -10, 10, -6, 0] } : { rotate: 0 }}
        transition={claimable ? { duration: 0.8, repeat: Infinity, repeatDelay: 2.2 } : undefined}>
        <GiftIcon size={26} />
        {claimable > 0 && <b className={css.dot}>{claimable}</b>}
      </motion.button>
      <AnimatePresence>
        {ready.length > 0 && (
          <motion.button className={css.waterAll} onClick={waterAll} disabled={busy}
            initial={{ opacity: 0, scale: 0.8, x: -10 }} animate={{ opacity: 1, scale: 1, x: 0 }} exit={{ opacity: 0, scale: 0.8 }}
            whileTap={{ scale: 0.94 }}>
            <DropIcon size={20} style={{ color: '#fff' }} />
            {busy ? 'Поливаем…' : ready.length === 1 ? 'Полить' : `Полить все · ${ready.length}`}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
