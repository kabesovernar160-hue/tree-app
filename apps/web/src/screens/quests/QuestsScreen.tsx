import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { QuestView } from '@tree/shared';
import { formatCountdown } from '../../hooks/useCountdown';
import { errorText, useStore } from '../../store';
import { haptic } from '../../telegram';
import { Button } from '../../ui/Button';
import { CheckIcon, CoinIcon, DropIcon, FertilizerIcon, GiftIcon, ParkIcon } from '../../ui/icons';
import { ProgressBar } from '../../ui/ProgressBar';
import { Skeleton } from '../../ui/Skeleton';
import { rewardPop, toast } from '../../ui/Toast';
import css from './Quests.module.css';

/** Мс до следующей полуночи UTC — тогда обновляются подарок и задания */
function useUntilUtcMidnight(skew: number) {
  const calc = () => {
    const now = Date.now() + skew;
    const next = new Date(now);
    next.setUTCHours(24, 0, 0, 0);
    return next.getTime() - now;
  };
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    const id = setInterval(() => setLeft(calc()), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skew]);
  return left;
}

const QUEST_ICON: Record<QuestView['id'], { icon: React.ReactNode; tone: string }> = {
  water: { icon: <DropIcon size={26} style={{ color: 'var(--water)' }} />, tone: 'var(--water-soft)' },
  fertilize: { icon: <FertilizerIcon size={28} />, tone: 'var(--accent-soft)' },
  happy: { icon: <span style={{ color: 'var(--primary)', display: 'flex' }}><ParkIcon size={26} /></span>, tone: 'var(--primary-soft)' },
};

export function QuestsScreen() {
  const { me, skew, claimDaily, claimQuest } = useStore();
  const left = useUntilUtcMidnight(skew);
  const [busy, setBusy] = useState<string | null>(null);

  if (!me) {
    return (
      <div className={css.wrap}>
        <Skeleton h={210} r={28} />
        <Skeleton h={96} r={22} style={{ marginTop: 26 }} />
        <Skeleton h={96} r={22} style={{ marginTop: 12 }} />
      </div>
    );
  }

  const { daily } = me;
  const onDaily = async () => {
    if (busy) return;
    setBusy('daily');
    try {
      const r = await claimDaily();
      haptic.success();
      rewardPop(r.reward, `Подарок дня ${r.me.daily.day}`);
    } catch (e) {
      haptic.error();
      toast(errorText(e), 'error');
    } finally {
      setBusy(null);
    }
  };

  const onQuest = async (q: QuestView) => {
    if (busy) return;
    setBusy(q.id);
    try {
      const r = await claimQuest(q.id);
      haptic.success();
      rewardPop(r.reward, 'Задание выполнено');
    } catch (e) {
      haptic.error();
      toast(errorText(e), 'error');
    } finally {
      setBusy(null);
    }
  };

  const doneCount = me.quests.filter((q) => q.claimed).length;

  return (
    <div className={css.wrap}>
      <motion.div className={css.daily} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <div className={css.dailyHead}>
          <motion.div className={css.giftBox}
            animate={daily.available ? { rotate: [0, -8, 8, -5, 0], scale: [1, 1.08, 1] } : {}}
            transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 1.6 }}>
            <GiftIcon size={44} />
          </motion.div>
          <div>
            <h2>Ежедневный подарок</h2>
            <p>{daily.available ? `День ${daily.day} серии — заходи каждый день, награда растёт` : `Серия: ${daily.streak} ${daily.streak === 1 ? 'день' : daily.streak < 5 ? 'дня' : 'дней'} подряд`}</p>
          </div>
        </div>
        <div className={css.days}>
          {daily.rewards.map((r, i) => {
            const day = i + 1;
            const got = day < daily.day || (!daily.available && day === daily.day);
            const today = day === daily.day;
            return (
              <div key={i} className={css.day} data-got={got} data-today={today && daily.available} data-big={day === daily.rewards.length}>
                <span>{day === daily.rewards.length ? '🎁' : `Д${day}`}</span>
                {got ? <CheckIcon size={18} /> : <CoinIcon size={18} />}
                <b>{r}</b>
              </div>
            );
          })}
        </div>
        {daily.available ? (
          <Button block size="l" onClick={onDaily} disabled={busy !== null}>
            <CoinIcon size={24} /> Забрать +{daily.reward}
          </Button>
        ) : (
          <div className={css.next}>Следующий подарок через <b>{formatCountdown(left)}</b></div>
        )}
      </motion.div>

      <div className={css.sectionHead}>
        <h2>Задания дня</h2>
        <span>{doneCount}/{me.quests.length} · обновятся через {formatCountdown(left).replace(/:\d\d$/, '')}</span>
      </div>

      <div className={css.list}>
        {me.quests.map((q, i) => {
          const ic = QUEST_ICON[q.id];
          return (
            <motion.div key={q.id} className={css.quest} data-state={q.claimed ? 'claimed' : q.done ? 'done' : 'todo'}
              initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.08 + i * 0.06 }}>
              <div className={css.questIcon} style={{ background: ic.tone }}>{ic.icon}</div>
              <div className={css.questBody}>
                <b>{q.title}</b>
                <div className={css.questProgress}>
                  <div style={{ flex: 1 }}><ProgressBar value={q.progress / q.target} height={10} color={q.done ? 'var(--primary)' : 'var(--accent)'} /></div>
                  <span>{q.progress}/{q.target}</span>
                </div>
              </div>
              {q.claimed ? (
                <div className={css.claimed}><CheckIcon size={20} /></div>
              ) : q.done ? (
                <motion.button className={css.claim} onClick={() => onQuest(q)} disabled={busy !== null}
                  animate={{ scale: [1, 1.06, 1] }} transition={{ duration: 1.2, repeat: Infinity }} whileTap={{ scale: 0.92 }}>
                  <CoinIcon size={18} /> +{q.reward}
                </motion.button>
              ) : (
                <div className={css.reward}><CoinIcon size={18} /> {q.reward}</div>
              )}
            </motion.div>
          );
        })}
      </div>
      <p className={css.foot}>Удобрения — в лавке. Задания и подарок обновляются в 03:00 по Москве.</p>
    </div>
  );
}
