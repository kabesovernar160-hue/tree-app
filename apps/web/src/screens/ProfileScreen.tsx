import { motion } from 'framer-motion';
import { useState } from 'react';
import { SPECIES } from '@tree/shared';
import { TreeArt } from '../art/TreeArt';
import { useStore } from '../store';
import { CoinIcon, DropIcon, FertilizerIcon, FlameIcon, GiftIcon, ShieldIcon, SproutIcon } from '../ui/icons';
import { ProgressBar } from '../ui/ProgressBar';
import { Skeleton } from '../ui/Skeleton';
import { DevPanel } from './dev/DevPanel';
import css from './Profile.module.css';

export function ProfileScreen({ onOpenTree }: { onOpenTree: (id: number) => void }) {
  const { me, park, refresh } = useStore();
  const [devOpen, setDevOpen] = useState(false);

  if (!me || !park) {
    return (
      <div className={css.wrap}>
        <div className={css.hero}><Skeleton w={96} h={96} r={48} /><Skeleton w={140} h={26} style={{ marginTop: 12 }} /></div>
        <div className={css.stats}>{[0, 1, 2].map((i) => <Skeleton key={i} h={104} r={20} />)}</div>
        <Skeleton h={76} r={20} style={{ marginTop: 22 }} />
        <Skeleton h={76} r={20} style={{ marginTop: 10 }} />
      </div>
    );
  }

  return (
    <div className={css.wrap}>
      <div className={css.hero}>
        <motion.div className={css.avatar} initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 16 }}>
          {me.photoUrl ? <img src={me.photoUrl} alt="" /> : <span>{me.firstName.slice(0, 1).toUpperCase()}</span>}
          <div className={css.badge}>🌿</div>
        </motion.div>
        <h1 className={css.name}>{me.firstName}</h1>
        <div className={css.role}>Садовник · {park.trees.length} из {park.maxSlots} участков</div>
      </div>

      <div className={css.stats}>
        <StatCard icon={<span style={{ color: 'var(--primary)' }}><SproutIcon size={30} /></span>} value={me.treesPlanted} label="Посажено деревьев" tone="var(--primary-soft)" />
        <StatCard icon={<FlameIcon size={30} />} value={me.bestStreak} label="Лучший streak" tone="var(--accent-soft)" />
        <StatCard icon={<CoinIcon size={30} />} value={me.coins} label="Монеты" tone="rgba(255,200,61,.2)" />
      </div>

      <div className={css.inv}>
        <div className={css.invItem}><FertilizerIcon size={28} /><b>{me.inventory.fertilizer}</b><span>удобрений</span></div>
        <div className={css.invItem}><ShieldIcon size={26} /><b>{me.inventory.shield}</b><span>щитов</span></div>
        <div className={css.invItem}><GiftIcon size={26} /><b>{me.daily.available ? Math.max(0, me.daily.streak - 1) : me.daily.streak}</b><span>серия подарков</span></div>
        <div className={css.invItem}><span className={css.invEmoji}>🏡</span><b>{me.decor.length}</b><span>декора</span></div>
      </div>

      <h2 className={css.section}>Мои деревья</h2>
      {park.trees.length === 0 && <div className={css.empty}>Пока пусто — посади первое дерево в парке 🌱</div>}
      <div className={css.list}>
        {park.trees.map((t, i) => (
          <motion.button key={t.id} className={css.row} onClick={() => onOpenTree(t.id)}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileTap={{ scale: 0.97 }}>
            <div className={css.rowArt}><TreeArt species={t.species} stage={t.stage} water={t.water} swayPhase={i} seed={t.id} /></div>
            <div className={css.rowInfo}>
              <b>{t.name}</b>
              <span>{SPECIES[t.species].title} · {t.stageName}</span>
              <div className={css.rowWater}>
                <DropIcon size={16} level={t.water / 100} style={{ color: t.thirsty ? 'var(--danger)' : 'var(--water)' }} />
                <div style={{ flex: 1 }}><ProgressBar value={t.water / 100} height={8} color={t.thirsty ? 'var(--danger)' : 'var(--water)'} /></div>
              </div>
            </div>
            <div className={css.rowStreak}><FlameIcon size={18} />{t.streak}</div>
          </motion.button>
        ))}
      </div>

      <h2 className={css.section}>Настройки</h2>
      <div className={css.settings}>
        {me.devTools && (
          <button className={css.setting} onClick={() => setDevOpen(true)}>
            <span className={css.settingIcon}>🛠</span>
            <span className={css.settingText}>Панель разработчика</span>
            <span className={css.tag}>БЕТА</span>
            <span className={css.chevron}>›</span>
          </button>
        )}
        <button className={css.setting} onClick={() => refresh()}>
          <span className={css.settingIcon}>🔄</span>
          <span className={css.settingText}>Обновить данные</span>
          <span className={css.chevron}>›</span>
        </button>
        <div className={css.setting}>
          <span className={css.settingIcon}>🌳</span>
          <span className={css.settingText}>Версия</span>
          <span className={css.settingValue}>0.3 · бета</span>
        </div>
      </div>
      <DevPanel open={devOpen} onClose={() => setDevOpen(false)} />
    </div>
  );
}

function StatCard({ icon, value, label, tone }: { icon: React.ReactNode; value: number; label: string; tone: string }) {
  return (
    <div className={css.stat}>
      <div className={css.statIcon} style={{ background: tone }}>{icon}</div>
      <b>{value.toLocaleString('ru-RU')}</b>
      <span>{label}</span>
    </div>
  );
}
