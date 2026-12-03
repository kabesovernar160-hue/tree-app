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
import { CalendarIcon, CoinIcon, DropIcon, FlameIcon, SproutIcon, TrophyIcon } from '../../ui/icons';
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
  const { park, water, reloadTree, skew } = useStore();
  const tree = park?.trees.find((t) => t.id === treeId) ?? null;
  const tod = useTimeOfDay();
  const [watering, setWatering] = useState(false);
  const [celebrate, setCelebrate] = useState<TreeDto | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => showBackButton(onClose), [onClose]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(id);
  }, [toast]);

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
      if (res.stageUp) setTimeout(() => setCelebrate(res), 500);
    } catch (e) {
      haptic.error();
      setToast(e instanceof ApiRequestError && e.status === 429 ? 'Дерево ещё не хочет пить' : errorText(e));
    } finally {
      setWatering(false);
    }
  }, [tree, watering, water]);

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
          <motion.div className={css.heroArt} animate={watering ? { y: [0, -4, 0] } : { y: 0 }} transition={{ duration: 0.6 }}>
            <TreeArt species={tree.species} stage={tree.stage} water={tree.water} watering={watering} seed={tree.id} />
          </motion.div>
          <div className={css.heroSoil}><SoilPatch /></div>
        </div>
        <AnimatePresence>{watering && <WateringCan />}</AnimatePresence>
        <div className={css.heroTint} style={{ background: pal.tint }} />
        {!inTelegram && (
          <button className={css.back} onClick={onClose} aria-label="Назад">‹</button>
        )}
      </div>

      <div className={css.body}>
        <div className={css.titleRow}>
          <h1 className={css.name}>{tree.name}</h1>
          <span className={css.chip}>{sp.emoji} {sp.title}</span>
        </div>
        <div className={css.subtitle}>Стадия {tree.stage + 1} из {STAGE_NAMES.length} · {tree.stageName}</div>

        <div className={css.card}>
          <div className={css.cardHead}>
            <span className={css.cardIcon} style={{ color: 'var(--primary)', background: 'var(--primary-soft)' }}><SproutIcon size={22} /></span>
            <span className={css.cardTitle}>Рост</span>
            <span className={css.cardValue}>{maxStage ? 'Максимум!' : `${tree.growthPoints} / ${tree.nextStageAt}`}</span>
          </div>
          <ProgressBar value={growth} />
          <div className={css.cardNote}>
            {maxStage ? 'Дерево выросло полностью 🎉' : `До стадии «${STAGE_NAMES[tree.stage + 1]}» — ещё ${pluralWaterings(toNext)}`}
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
        <Button variant="water" size="l" block disabled={!tree.canWater || watering} onClick={onWater}>
          {watering ? 'Поливаем…' : tree.canWater ? <><DropIcon size={24} style={{ color: '#fff' }} /> Полить</> : <>⏳ Полить через {formatCountdown(left)}</>}
        </Button>
        {!tree.canWater && !watering && (
          <div className={css.actionHint}>Поливать можно раз в {DEFAULT_CONFIG.waterCooldownHours} ч — время берётся с сервера</div>
        )}
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div className={css.toast} initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -30, opacity: 0 }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
      <Celebration tree={celebrate} onClose={() => setCelebrate(null)} />
    </div>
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
