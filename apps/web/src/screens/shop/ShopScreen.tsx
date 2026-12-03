import { motion } from 'framer-motion';
import { useState } from 'react';
import { CONSUMABLE_IDS, DECOR_IDS, SHOP_ITEMS, type ConsumableId, type ShopItemId } from '@tree/shared';
import { DecorArt } from '../../scene/Decor';
import { errorText, useStore } from '../../store';
import { haptic } from '../../telegram';
import { CheckIcon, CoinIcon, FertilizerIcon, ShieldIcon } from '../../ui/icons';
import { Skeleton } from '../../ui/Skeleton';
import { toast } from '../../ui/Toast';
import css from './Shop.module.css';

const CONSUMABLE_ART: Record<ConsumableId, React.ReactNode> = {
  fertilizer: <FertilizerIcon size={54} />,
  shield: <ShieldIcon size={52} />,
};

export function ShopScreen() {
  const { me, buy } = useStore();
  const [busy, setBusy] = useState<ShopItemId | null>(null);

  if (!me) {
    return (
      <div className={css.wrap}>
        <Skeleton h={150} r={28} />
        <div className={css.grid} style={{ marginTop: 24 }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} h={190} r={22} />)}</div>
      </div>
    );
  }

  const onBuy = async (id: ShopItemId) => {
    if (busy) return;
    const price = me.shopPrices[id];
    if (me.coins < price) {
      haptic.error();
      toast(`Не хватает ${price - me.coins} монет — деревья накопят 🌳`, 'error');
      return;
    }
    setBusy(id);
    haptic.medium();
    try {
      await buy(id);
      haptic.success();
      const item = SHOP_ITEMS[id];
      toast(item.kind === 'decor' ? `${item.title} уже в саду! 🏡` : `${item.title}: +1 в запасе`, 'success');
    } catch (e) {
      haptic.error();
      toast(errorText(e), 'error');
    } finally {
      setBusy(null);
    }
  };

  const PriceBtn = ({ id, owned }: { id: ShopItemId; owned?: boolean }) => {
    const price = me.shopPrices[id];
    if (owned) return <div className={css.owned}><CheckIcon size={16} /> В саду</div>;
    return (
      <motion.button className={css.price} data-poor={me.coins < price} disabled={busy !== null}
        onClick={() => onBuy(id)} whileTap={{ scale: 0.93 }}>
        {busy === id ? '…' : <><CoinIcon size={18} /> {price}</>}
      </motion.button>
    );
  };

  return (
    <div className={css.wrap}>
      <motion.div className={css.hero} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <div className={css.heroText}>
          <h1>Лавка садовника</h1>
          <p>Удобрения, защита серии и украшения для сада. Монеты приносят напоенные деревья.</p>
        </div>
        <div className={css.heroArt}><StallArt /></div>
      </motion.div>

      <h2 className={css.section}>Для деревьев</h2>
      <div className={css.items}>
        {CONSUMABLE_IDS.map((id, i) => {
          const item = SHOP_ITEMS[id];
          return (
            <motion.div key={id} className={css.item} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.05 * i }}>
              <div className={css.itemArt} data-tone={id}>{CONSUMABLE_ART[id]}</div>
              <div className={css.itemBody}>
                <b>{item.title}</b>
                <span>{item.description}</span>
                <i>В запасе: {me.inventory[id]}</i>
              </div>
              <PriceBtn id={id} />
            </motion.div>
          );
        })}
      </div>

      <h2 className={css.section}>Декор сада</h2>
      <div className={css.grid}>
        {DECOR_IDS.map((id, i) => {
          const item = SHOP_ITEMS[id];
          const owned = me.decor.includes(id);
          return (
            <motion.div key={id} className={css.decor} data-owned={owned}
              initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 + 0.04 * i }}>
              <div className={css.decorArt}>
                <DecorArt id={id} width={id === 'pond' ? 120 : id === 'lantern' || id === 'birdhouse' ? 34 : id === 'fence' ? 96 : 84} lit={id === 'lantern'} />
              </div>
              <b>{item.title}</b>
              <span>{item.description}</span>
              <PriceBtn id={id} owned={owned} />
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function StallArt() {
  return (
    <svg width="118" height="104" viewBox="0 0 220 190" aria-hidden>
      <ellipse cx="110" cy="178" rx="96" ry="10" fill="rgba(0,0,0,.08)" />
      <rect x="34" y="70" width="152" height="104" rx="12" fill="#F6E2C0" />
      <rect x="34" y="150" width="152" height="24" rx="8" fill="#D9B88B" />
      <rect x="86" y="104" width="48" height="70" rx="8" fill="#B07A52" />
      <circle cx="124" cy="140" r="3.5" fill="#FFC83D" />
      <rect x="46" y="96" width="30" height="30" rx="6" fill="#CDEEFC" />
      <rect x="144" y="96" width="30" height="30" rx="6" fill="#CDEEFC" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={`M${24 + i * 21.5} 48 h21.5 v26 a10.75 10.75 0 0 1 -21.5 0 Z`} fill={i % 2 ? '#FFFFFF' : '#4CB050'} />
      ))}
      <rect x="20" y="36" width="180" height="16" rx="8" fill="#3A8F3E" />
      <motion.g animate={{ rotate: [-3, 3, -3] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }} style={{ originX: '110px', originY: '10px' }}>
        <path d="M90 10 L80 30 M130 10 L140 30" stroke="#8A5A3A" strokeWidth="3" />
        <rect x="64" y="14" width="92" height="28" rx="9" fill="#FFC83D" />
        <text x="110" y="34" textAnchor="middle" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="15" fill="#7A4E2D">ЛАВКА</text>
      </motion.g>
      <path d="M54 150 h20 l-3 22 h-14 Z" fill="#E07B54" />
      <circle cx="64" cy="142" r="10" fill="#6DBB52" />
      <path d="M150 150 h20 l-3 22 h-14 Z" fill="#E07B54" />
      <circle cx="156" cy="143" r="7" fill="#F5A9C6" /><circle cx="165" cy="140" r="7" fill="#F5A9C6" />
    </svg>
  );
}
