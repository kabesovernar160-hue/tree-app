import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_CONFIG, SPECIES, STAGE_NAMES, type TreeDto } from '@tree/shared';
import { ApiRequestError } from '../../api';
import { TreeArt } from '../../art/TreeArt';
import { formatCountdown, useCountdown } from '../../hooks/useCountdown';
import { useTimeOfDay } from '../../hooks/useTimeOfDay';
import { Hills } from '../../scene/Hills';
import { SCENE } from '../../scene/palette';
import { Sky } from '../../scene/Sky';
import { SoilPatch } from '../../scene/SoilPatch';
import { errorText, useStore } from '../../store';
import { haptic, inTelegram, showBackButton } from '../../telegram';
import { Button } from '../../ui/Button';
import { CalendarIcon, ChevronLeftIcon, CoinIcon, DropIcon, FertilizerIcon, FlameIcon, GemIcon, ShieldIcon, SproutIcon, TrophyIcon } from '../../ui/icons';
import { rewardPop, toast } from '../../ui/Toast';
import { ProgressBar } from '../../ui/ProgressBar';
import { Skeleton } from '../../ui/Skeleton';
import { Celebration } from './Celebration';
import css from './Tree.module.css';
import { WateringCan } from './WateringCan';

function pluralWaterings(n: number) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return `${n} полив`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} полива`;
  return `${n} поливов`;
}

function pluralDays(n: number) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'день';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'дня';
  return 'дней';
}

export function TreeScreen({ treeId, onClose }: { treeId: number; onClose: () => void }) {
  const { park, me, water, fertilize, reloadTree, skew } = useStore();
  const tree = park?.trees.find((t) => t.id === treeId) ?? null;
  const tod = useTimeOfDay();
  const [watering, setWatering] = useState(false);
  const [feeding, setFeeding] = useState(false);
  const [celebrate, setCelebrate] = useState<TreeDto | null>(null);

  useEffect(() => showBackButton(onClose), [onClose]);

  const left = useCountdown(tree?.canWater ? null : tree?.nextWaterAt ?? null, skew, () => reloadTree(treeId).catch(() => {}));

  const onWater = useCallback(async () => {
    if (!tree || watering) return;
    haptic.medium();
    setWatering(true);
    const started = Date.now();
    try {
      const res = await water(tree.id);
      // даём лейке доиграть
      await new Promise((r) => setTimeout(r, Math.max(0, 1500 - (Date.now() - started))));
      haptic.success();
      if (res.shieldUsed) toast(`🛡 Щит спас серию: ${res.streak} ${pluralDays(res.streak)} подряд!`, 'success');
      if (res.stageUp) setTimeout(() => setCelebrate(res), 500);
    } catch (e) {
      haptic.error();
      toast(e instanceof ApiRequestError && e.status === 429 ? 'Дерево ещё не хочет пить' : errorText(e), 'error');
    } finally {
      setWatering(false);
    }
  }, [tree, watering, water]);

  const onFertilize = useCallback(async () => {
    if (!tree || feeding || watering) return;
    if (!me?.inventory.fertilizer) {
      haptic.error();
      toast('Нет удобрения — загляни в лавку 🛒', 'error');
      return;
    }
    haptic.medium();
    setFeeding(true);
    try {
      const res = await fertilize(tree.id);
      await new Promise((r) => setTimeout(r, 900));
      haptic.success();
      if (res.stageUp) setTimeout(() => setCelebrate(res), 300);
      else toast('🌱 +1 к росту', 'success');
    } catch (e) {
      haptic.error();
      toast(errorText(e), 'error');
    } finally {
      setFeeding(false);
    }
  }, [tree, feeding, watering, me, fertilize]);

  if (!tree) {
    return (
      <div className={css.screen}>
        <div className={css.hero}><Sky tod={tod} compact /></div>
        <div className={css.body}>
          <Skeleton w="60%" h={32} />
          <Skeleton h={90} r={20} style={{ marginTop: 16 }} />
          <Skeleton h={90} r={20} style={{ marginTop: 12 }} />
        </div>
      </div>
    );
  }

  const sp = SPECIES[tree.species];
  const maxStage = tree.nextStageAt === null;
  const growth = maxStage ? 1 : (tree.growthPoints - tree.stageStartAt) / (tree.nextStageAt! - tree.stageStartAt);
  const toNext = maxStage ? 0 : tree.nextStageAt! - tree.growthPoints;
  const pal = SCENE[tod];

  return (
    <div className={css.screen}>
      <div className={css.hero}>
        <Sky tod={tod} compact />
        <div className={css.heroHills}><Hills tod={tod} height={90} /></div>
        <div className={css.heroGround} style={{ background: `linear-gradient(180deg, ${pal.grass}, ${pal.grassDark})` }} />
        <div className={css.heroTree}>
          <motion.div className={css.heroArt} animate={watering || feeding ? { y: [0, -4, 0] } : { y: 0 }} transition={{ duration: 0.6 }}>
            <TreeArt species={tree.species} stage={tree.stage} water={tree.water} watering={watering || feeding} seed={tree.id} />
          </motion.div>
          <AnimatePresence>{feeding && <FeedSparkles />}</AnimatePresence>
          <div className={css.heroSoil}><SoilPatch /></div>
        </div>
        <AnimatePresence>{watering && <WateringCan />}</AnimatePresence>
        <div className={css.heroTint} style={{ background: pal.tint }} />
        {!inTelegram && (
          <button className={css.back} onClick={onClose} aria-label="Назад"><ChevronLeftIcon size={22} /></button>
        )}
      </div>

      <div className={css.body}>
        <div className={css.titleRow}>
          <h1 className={css.name}>{tree.name}</h1>
          <span className={css.chip}>{sp.emoji} {sp.title}</span>
          {sp.premium && (
            <span className={css.chip} data-premium="true"><GemIcon size={16} /> ×{DEFAULT_CONFIG.speciesIncome[tree.species]} дохода</span>
          )}
        </div>
        <div className={css.subtitle}>Стадия {tree.stage + 1} из {STAGE_NAMES.length} · {tree.stageName}</div>

        <div className={css.pills}>
          <span className={css.pill} data-tone={tree.thirsty ? 'danger' : 'water'}><DropIcon size={18} level={tree.water / 100} /> {tree.water}%</span>
          <span className={css.pill} data-tone="coin"><CoinIcon size={18} /> {tree.incomePerHour > 0 ? `+${tree.incomePerHour}/ч` : '0/ч'}</span>
          <span className={css.pill} data-tone="fire"><FlameIcon size={18} /> {tree.streak}</span>
        </div>

        {tree.brokenStreak > 0 && (
          <div className={css.shield} data-has={(me?.inventory.shield ?? 0) > 0}>
            <ShieldIcon size={36} />
            <div>
              <b>Серия {tree.brokenStreak} {pluralDays(tree.brokenStreak)} сгорела</b>
              <span>{(me?.inventory.shield ?? 0) > 0
                ? `Щит спасёт её при следующем поливе (щитов: ${me!.inventory.shield})`
                : 'Щит серии из лавки мог бы её спасти. Купи и полей!'}</span>
            </div>
          </div>
        )}

        <div className={css.card}>
          <div className={css.cardHead}>
            <span className={css.cardIcon} style={{ color: 'var(--primary)', background: 'var(--primary-soft)' }}><SproutIcon size={22} /></span>
            <span className={css.cardTitle}>Рост</span>
            <span className={css.cardValue}>{maxStage ? 'Максимум!' : `${tree.growthPoints} / ${tree.nextStageAt}`}</span>
          </div>
          <ProgressBar value={growth} />
          <div className={css.cardNote}>
            {maxStage ? 'Дерево выросло полностью 🎉' : `До стадии «${STAGE_NAMES[tree.stage + 1]}» — ещё ${pluralWaterings(toNext)}. Удобрение даёт +1`}
          </div>
        </div>

        <div className={css.card}>
          <div className={css.cardHead}>
            <span className={css.cardIcon} style={{ color: tree.thirsty ? 'var(--danger)' : 'var(--water)', background: tree.thirsty ? 'var(--danger-soft)' : 'var(--water-soft)' }}>
              <DropIcon size={22} level={tree.water / 100} />
            </span>
            <span className={css.cardTitle}>Вода</span>
            <span className={css.cardValue} style={{ color: tree.thirsty ? 'var(--danger)' : undefined }}>{tree.water}%</span>
          </div>
          <ProgressBar value={tree.water / 100} color={tree.thirsty ? 'var(--danger)' : 'linear-gradient(90deg,#7fd0ff,var(--water))'} />
          <div className={css.cardNote}>
            {tree.thirsty ? 'Дерево вянет — срочно полей!' : tree.water === 100 ? `Напоено. Вода начнёт убывать через сутки после полива` : 'Скоро захочет пить'}
          </div>
        </div>

        <div className={css.income} data-off={tree.incomePerHour === 0}>
          <CoinIcon size={34} />
          <div>
            <b>{tree.incomePerHour > 0 ? `+${tree.incomePerHour} монет в час` : 'Не приносит монет'}</b>
            <span>
              {tree.incomePerHour > 0
                ? 'Капают на баланс сами, пока дерево напоено'
                : tree.stage === 0 ? 'Семечко ещё не приносит доход — пусть подрастёт' : 'Дерево хочет пить — полей, и доход вернётся'}
            </span>
          </div>
        </div>

        <div className={css.stats}>
          <Stat icon={<FlameIcon size={26} />} value={tree.streak} label={`${pluralDays(tree.streak)} подряд`} />
          <Stat icon={<TrophyIcon size={26} />} value={tree.bestStreak} label="лучший streak" />
          <Stat icon={<span style={{ color: 'var(--accent)' }}><CalendarIcon size={26} /></span>}
            value={new Date(tree.plantedAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })} label="посажено" />
        </div>
        <div className={css.spacer} />
      </div>

      <div className={css.actions}>
        <div className={css.actionRow}>
          <Button variant="water" size="l" block disabled={!tree.canWater || watering} onClick={onWater}>
            {watering ? 'Поливаем…' : tree.canWater ? <><DropIcon size={24} style={{ color: '#fff' }} /> Полить</> : <>⏳ {formatCountdown(left)}</>}
          </Button>
          <motion.button className={css.feed} onClick={onFertilize} disabled={feeding || !tree.canFertilize}
            whileTap={{ scale: 0.92 }} aria-label="Удобрить">
            <FertilizerIcon size={34} />
            <b className={css.feedCount} data-empty={!me?.inventory.fertilizer}>{me?.inventory.fertilizer ?? 0}</b>
          </motion.button>
        </div>
        {!tree.canWater && !watering && (
          <div className={css.actionHint}>
            Поливать можно раз в {DEFAULT_CONFIG.waterCooldownHours} ч{!tree.canFertilize ? ' · удобрять — раз в сутки' : ''}
          </div>
        )}
      </div>
      <Celebration tree={celebrate} onClose={() => setCelebrate(null)} />
    </div>
  );
}

/** Зелёные искорки от удобрения */
function FeedSparkles() {
  return (
    <motion.div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} exit={{ opacity: 0 }}>
      {Array.from({ length: 10 }, (_, i) => (
        <motion.div key={i}
          style={{ position: 'absolute', left: `${20 + ((i * 37) % 60)}%`, bottom: 20, width: 10, height: 10, borderRadius: '50% 0', background: i % 2 ? '#94D46E' : '#FFD166', rotate: 45 }}
          initial={{ y: 0, opacity: 0, scale: 0.4 }}
          animate={{ y: -120 - (i % 3) * 40, opacity: [0, 1, 0], scale: [0.4, 1.1, 0.6] }}
          transition={{ duration: 1.1, delay: i * 0.06, ease: 'easeOut' }} />
      ))}
    </motion.div>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: number | string; label: string }) {
  return (
    <div className={css.stat}>
      {icon}
      <b>{value}</b>
      <span>{label}</span>
    </div>
  );
}
