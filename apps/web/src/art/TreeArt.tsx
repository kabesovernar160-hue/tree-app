/**
 * Рисунок дерева. ВЛАДЕЛЕЦ: часть A (см. docs/STAGE2_PLAN.md). Props — часть контракта, не менять без договорённости.
 *
 * Геометрия: viewBox 0 0 200 240, основание ствола — точка (100, 240), т.е. нижний центр.
 * Земля/участок НЕ рисуются — их рисует сцена. Компонент заполняет контейнер по ширине
 * (или задайте size), высота = ширина * 1.2. Ничего не рисуется за пределами viewBox
 * (кроме искр роста, они могут слегка выходить — overflow: visible).
 *
 * Анимации (Framer Motion): покачивание на ветру, дрожь листьев при поливе (watering),
 * «вырастание» при смене стадии + искры, поникание и выцветание при жажде (water < 50).
 * Уважает prefers-reduced-motion.
 *
 * Стадии 0..MAX_STAGE (8 штук, см. STAGE_NAMES). seed (обычно tree.id) делает дерево уникальным:
 * пропорции, наклон, оттенок, раскладка кроны, цвет яблок. Без seed рисуется эталон вида.
 */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { MAX_STAGE, type SpeciesId } from '@tree/shared';
import { paletteFor } from './palette';
import { ArtDefs, buildTree, FIRST_TREE_STAGE, Germ, MAPLE_LEAF, Seed, Sprout } from './species';
import { traitsFor } from './traits';

export interface TreeArtProps {
  species: SpeciesId;
  /** 0..MAX_STAGE */
  stage: number;
  /** 0..100; ниже 50 дерево никнет и тускнеет. По умолчанию 100 */
  water?: number;
  /** true на время анимации полива (~1.2 с) — листья дрожат */
  watering?: boolean;
  /** Ширина в px; без неё — 100% ширины контейнера */
  size?: number;
  /** Сдвиг фазы покачивания, чтобы деревья в парке качались не синхронно (например, slotIndex) */
  swayPhase?: number;
  /** Индивидуальность дерева (обычно tree.id). Без него — эталонный рисунок вида */
  seed?: number;
  className?: string;
}

const THIRSTY_BELOW = 50;
/** Центр и верхушка рисунка для ранних стадий (семечко, проросток, росток) */
const EARLY_CENTER_Y = [226, 214, 196];
const EARLY_TOP_Y = [204, 180, 172];

const clampStage = (s: number) => Math.max(0, Math.min(MAX_STAGE, Math.round(s)));

/**
 * Высота рисунка над основанием, доля от высоты viewBox (0..1) — например, чтобы повесить
 * над кроной индикатор. Учитывает индивидуальные пропорции дерева (seed).
 */
export function treeTopFraction(species: SpeciesId, stage: number, seed?: number): number {
  const st = clampStage(stage);
  const top = st < FIRST_TREE_STAGE ? EARLY_TOP_Y[st] : buildTree(species, paletteFor(species, 0), st, traitsFor(species, seed)).top;
  return (240 - top) / 240;
}

export function TreeArt({ species, stage: rawStage, water = 100, watering = false, size, swayPhase = 0, seed, className }: TreeArtProps) {
  const stage = clampStage(rawStage);
  const reduce = useReducedMotion() ?? false;
  const dryness = water >= THIRSTY_BELOW ? 0 : (THIRSTY_BELOW - water) / THIRSTY_BELOW;
  const traits = traitsFor(species, seed);
  const pal = paletteFor(species, dryness, traits.tint);

  // Искры — только при росте во время жизни компонента, не при первом рендере
  const prevStage = useRef(stage);
  const [burst, setBurst] = useState(0);
  useEffect(() => {
    if (stage > prevStage.current) setBurst((b) => b + 1);
    prevStage.current = stage;
  }, [stage]);

  const swayAmp = stage === 0 ? 0 : (1.4 - dryness * 0.8) * (stage >= FIRST_TREE_STAGE + 1 ? 1 : 1.4);
  const swayDuration = 3.6 + (swayPhase % 3) * 0.35;

  let body: React.ReactNode;
  let sparkleY = EARLY_CENTER_Y[Math.min(stage, EARLY_CENTER_Y.length - 1)];
  if (stage === 0) {
    body = <Seed species={species} />;
  } else if (stage === 1) {
    body = <Germ species={species} droop={dryness} />;
  } else if (stage === 2) {
    body = <Sprout species={species} pal={pal} droop={dryness} />;
  } else {
    const parts = buildTree(species, pal, stage, traits);
    sparkleY = parts.crownCenter[1];
    body = (
      <g>
        {parts.trunk}
        {/* поникание при жажде */}
        <motion.g
          initial={false}
          animate={{ y: dryness * 6, scaleY: 1 - dryness * 0.07 }}
          transition={{ duration: 0.8 }}
          style={{ originX: 0.5, originY: 1 }}
        >
          {/* дрожь листьев при поливе */}
          <motion.g
            animate={
              watering && !reduce
                ? { rotate: [0, -2.5, 2.5, -2, 2, -1, 0], scale: [1, 1.04, 0.98, 1.03, 0.99, 1.01, 1] }
                : { rotate: 0, scale: 1 }
            }
            transition={{ duration: 1.1, ease: 'easeInOut' }}
            style={{ originX: 0.5, originY: 0.9 }}
          >
            {parts.crown}
          </motion.g>
        </motion.g>
        {species === 'sakura' && stage >= MAX_STAGE - 1 && !reduce && <FallingPetals y0={parts.crownCenter[1]} />}
        {species === 'maple' && stage >= MAX_STAGE - 2 && !reduce && (
          <FallingPetals y0={parts.crownCenter[1]} leaf colors={[pal.accent ?? pal.light, pal.main, pal.light]} />
        )}
      </g>
    );
  }

  return (
    <svg
      viewBox="0 0 200 240"
      width={size}
      height={size ? size * 1.2 : undefined}
      className={className}
      style={{ overflow: 'visible', display: 'block', ...(size ? {} : { width: '100%', height: 'auto' }) }}
      aria-hidden
    >
      <ArtDefs />
      {/* ветер: всё дерево качается вокруг основания ствола */}
      <motion.g
        animate={reduce || swayAmp === 0 ? { rotate: 0 } : { rotate: [-swayAmp, swayAmp] }}
        transition={{ duration: swayDuration, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut', delay: (swayPhase * 0.6) % 2 }}
        style={{ originX: 0.5, originY: 1 }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.g
            key={stage}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.85, opacity: 0, transition: { duration: 0.25 } }}
            transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 170, damping: 11, delay: 0.15 }}
            style={{ originX: 0.5, originY: 1 }}
          >
            {body}
          </motion.g>
        </AnimatePresence>
      </motion.g>
      {burst > 0 && !reduce && <Sparkles key={burst} cy={sparkleY} />}
    </svg>
  );
}

function Sparkles({ cy }: { cy: number }) {
  const rays = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2);
  return (
    <g pointerEvents="none">
      {rays.map((a, i) => {
        const dist = 55 + (i % 3) * 18;
        return (
          <motion.path
            key={i}
            d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z"
            fill={i % 2 ? '#FFD166' : '#FFFFFF'}
            initial={{ x: 100, y: cy, scale: 0, opacity: 1 }}
            animate={{ x: 100 + Math.cos(a) * dist, y: cy + Math.sin(a) * dist, scale: [0, 1.3, 0.6], opacity: [1, 1, 0], rotate: 90 }}
            transition={{ duration: 1.1, ease: 'easeOut', delay: 0.2 }}
          />
        );
      })}
    </g>
  );
}

/** Падающие лепестки сакуры или (leaf) кленовые листья */
function FallingPetals({ y0, leaf = false, colors = ['#F9C2D5'] }: { y0: number; leaf?: boolean; colors?: string[] }) {
  const petals = [
    { x: 60, delay: 0, drift: 18 },
    { x: 112, delay: 1.6, drift: -14 },
    { x: 146, delay: 3.1, drift: 12 },
    { x: 84, delay: 4.4, drift: -10 },
  ];
  return (
    <g pointerEvents="none">
      {petals.map((p, i) => {
        const motionProps = {
          fill: colors[i % colors.length],
          initial: { x: p.x, y: y0, opacity: 0, rotate: 0 },
          animate: { x: [p.x, p.x + p.drift, p.x - p.drift / 2], y: [y0, (y0 + 236) / 2, 236], opacity: [0, 1, 0], rotate: [0, 120, 240] },
          transition: { duration: leaf ? 6 : 5, repeat: Infinity, delay: p.delay, ease: 'linear' as const, repeatDelay: 1.5 },
        };
        return leaf
          ? <motion.path key={i} d={MAPLE_LEAF} {...motionProps} />
          : <motion.ellipse key={i} rx="3.5" ry="2.2" {...motionProps} />;
      })}
    </g>
  );
}
