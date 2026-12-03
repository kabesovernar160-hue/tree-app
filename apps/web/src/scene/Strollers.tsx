/**
 * Прохожие сада — двое NPC. Гуляют то вдвоём (рядом по дорожке), то поодиночке:
 * подходят к деревьям и показывают на них (у дерева, которое хочет пить, — 💧),
 * садятся на скамейку вдали, иногда просто прогуливаются. Разошлись — потом встречаются и машут.
 *
 * Перспектива: чем ближе к горизонту, тем меньше (depthScale) и тем глубже в сцене (groundZ):
 * прохожий заходит за деревья дальнего ряда и проходит перед деревьями ближнего.
 * Ходят по дорожке, чтобы не «проходить сквозь» деревья. pointer-events: none.
 */
import { motion, motionValue, useReducedMotion, useTransform, type MotionValue } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { TreeDto } from '@tree/shared';
import { depthScale, groundZ, type ParkLayout } from '../screens/park/layout';
import { DecorArt } from './Decor';
import { chance, check, newRun, pick, rand, sleep, start, stop, tween } from './script';

interface Look {
  skin: string;
  hair: string;
  hairStyle: 'bun' | 'short';
  /** Платье — иначе рубашка и брюки */
  dress: boolean;
  top: string;
  bottom: string;
  shoes: string;
  cap?: string;
}

const PEOPLE: Look[] = [
  { skin: '#F6CBAA', hair: '#8A3F1E', hairStyle: 'bun', dress: true, top: '#FF8A5B', bottom: '#F6CBAA', shoes: '#6B3B26' },
  { skin: '#E3AE86', hair: '#3B2A20', hairStyle: 'short', dress: false, top: '#4F9BE8', bottom: '#3D4F7A', shoes: '#2E2E2E', cap: '#E5483B' },
];

type Pose = 'walk' | 'stand' | 'point' | 'sit';

interface View {
  pose: Pose;
  facing: 1 | -1;
  bubble: string | null;
}

/** Скорость шага у переднего ряда, px/с (у горизонта медленнее — перспектива) */
const SPEED = 30;
const LIKES = ['😍', '✨', '🌳', '👍', '❤️'];

export function Strollers({ layout, trees }: { layout: ParkLayout; trees: TreeDto[] }) {
  const reduce = useReducedMotion() ?? false;
  const treesRef = useRef(trees);
  treesRef.current = trees;

  const W = layout.width;
  const cx = W / 2;
  const s = (y: number) => depthScale(layout, y);
  /** Рост человека у переднего ряда */
  const H0 = layout.slots[0].artW * 0.34;
  /** Полрасстояния между идущими рядом (у переднего ряда): чтобы фигуры не сливались */
  const LANE = H0 * 0.27;

  // скамейка вдали: справа у горизонта, за задним рядом деревьев
  const bench = useMemo(() => {
    const y = layout.horizonY + 28;
    const w = H0 * s(y) * 0.85;
    const x = Math.min(W * 0.88, W - w / 2 - 6);
    return { x, y, w, seats: [x - w * 0.2, x + w * 0.2] };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout]);

  const [pos] = useState(() => PEOPLE.map(() => ({ x: motionValue(0), y: motionValue(0) })));
  const [views, setViews] = useState<View[]>(() => PEOPLE.map(() => ({ pose: 'stand', facing: 1, bubble: null })));
  // направление взгляда нужно сценарию синхронно (state обновится позже) — дублируем в ref
  const facingRef = useRef<(1 | -1)[]>(PEOPLE.map(() => 1));
  const setView = (i: number, patch: Partial<View>) => {
    if (patch.facing) facingRef.current[i] = patch.facing;
    setViews((v) => v.map((o, j) => (j === i ? { ...o, ...patch } : o)));
  };

  useEffect(() => {
    if (reduce) {
      // без анимаций: оба сидят на скамейке
      pos.forEach((p, i) => { p.x.set(bench.seats[i]); p.y.set(bench.y); });
      setViews(PEOPLE.map(() => ({ pose: 'sit', facing: 1, bubble: null })));
      return;
    }
    const run = newRun();
    const { rowsY, slots } = layout;
    const lastTree: (number | null)[] = [null, null];

    const leg = async (i: number, tx: number, ty: number) => {
      const { x, y } = pos[i];
      const fx = x.get();
      const fy = y.get();
      const d = Math.hypot(tx - fx, ty - fy);
      if (d < 1) return;
      if (Math.abs(tx - fx) > 1) setView(i, { facing: tx > fx ? 1 : -1 });
      const duration = d / (SPEED * s((fy + ty) / 2));
      await Promise.all([tween(run, x, tx, { duration }), tween(run, y, ty, { duration })]);
    };

    /** Дойти до точки: к дорожке, по дорожке до нужной глубины, потом к цели. lane — сторона дорожки */
    const walkTo = async (i: number, tx: number, ty: number, lane = 0) => {
      setView(i, { pose: 'walk', bubble: null });
      const laneX = (yy: number) => cx + lane * LANE * s(yy);
      const { x, y } = pos[i];
      if (Math.abs(y.get() - ty) > 6) {
        if (Math.abs(x.get() - laneX(y.get())) > 4) await leg(i, laneX(y.get()), y.get());
        await leg(i, laneX(ty), ty);
      }
      await leg(i, tx, ty);
      setView(i, { pose: 'stand' });
    };

    /** Где встать у дерева: со стороны дорожки. far — второй из пары встаёт чуть дальше */
    const spotAt = (t: TreeDto, far: boolean) => {
      const p = slots[t.slotIndex];
      const side: 1 | -1 = p.x < cx ? -1 : 1;
      return { x: p.x - side * p.artW * (far ? 0.52 : 0.36), y: p.y + (far ? 8 : 5), side };
    };

    const chooseTree = (i: number) => {
      const all = treesRef.current.filter((t) => slots[t.slotIndex] && t.id !== lastTree[i]);
      if (!all.length) return null;
      // деревья, которые хотят пить, привлекают внимание чаще
      const thirsty = all.filter((t) => t.thirsty);
      const t = thirsty.length && chance(0.5) ? pick(thirsty) : pick(all);
      lastTree[i] = t.id;
      return t;
    };

    const reaction = (t: TreeDto) => (t.thirsty ? '💧' : pick(LIKES));

    const lookAround = async (i: number) => {
      await sleep(run, rand(600, 1300));
      setView(i, { facing: facingRef.current[i] === 1 ? -1 : 1 });
      await sleep(run, rand(600, 1200));
    };
    const sitDown = async (i: number) => {
      await walkTo(i, bench.seats[i], bench.y);
      setView(i, { pose: 'sit', facing: 1 });
    };

    const stroll = async (i: number, lane = 0) => {
      const y = rand(layout.horizonY + 50, rowsY[0] + 6);
      await walkTo(i, cx + lane * LANE * s(y) + rand(-6, 6), y, lane);
      await lookAround(i);
    };

    /** Один шаг вдвоём */
    const pairStep = async () => {
      const r = Math.random();
      const tree = r < 0.6 ? chooseTree(0) : null;
      if (tree) {
        const a = spotAt(tree, false);
        const b = spotAt(tree, true);
        await Promise.all([walkTo(0, a.x, a.y, -1), walkTo(1, b.x, b.y, 1)]);
        const [pointer, other] = chance(0.5) ? [0, 1] : [1, 0];
        setView(pointer, { pose: 'point', facing: a.side, bubble: reaction(tree) });
        setView(other, { pose: 'stand', facing: a.side });
        await sleep(run, rand(1300, 2000));
        if (chance(0.6)) setView(other, { bubble: tree.thirsty ? '💧' : pick(LIKES) });
        await sleep(run, rand(1500, 2500));
        setView(pointer, { pose: 'stand', bubble: null });
        setView(other, { bubble: null });
      } else if (r < 0.85) {
        await Promise.all([sitDown(0), sitDown(1)]);
        await sleep(run, rand(2500, 4000));
        if (chance(0.5)) setView(pick([0, 1]), { bubble: pick(['☺️', '🌤️', '💬']) });
        await sleep(run, rand(3000, 5000));
        setView(0, { bubble: null, pose: 'stand' });
        setView(1, { bubble: null, pose: 'stand' });
        await sleep(run, 400);
      } else {
        const y = rand(layout.horizonY + 50, rowsY[0] + 6);
        await Promise.all([walkTo(0, cx - LANE * s(y), y, -1), walkTo(1, cx + LANE * s(y), y + 3, 1)]);
        setView(0, { facing: 1 });
        setView(1, { facing: -1, bubble: pick(['💬', '😄']) });
        await sleep(run, rand(1500, 2500));
        setView(1, { bubble: null });
      }
    };

    /** Несколько шагов поодиночке */
    const soloSteps = async (i: number, n: number) => {
      for (let k = 0; k < n; k++) {
        check(run);
        const r = Math.random();
        const tree = r < 0.55 ? chooseTree(i) : null;
        if (tree) {
          const p = spotAt(tree, i === 1);
          await walkTo(i, p.x, p.y);
          setView(i, { pose: 'point', facing: p.side, bubble: reaction(tree) });
          await sleep(run, rand(2200, 3500));
          setView(i, { pose: 'stand', bubble: null });
        } else if (r < 0.75) {
          await sitDown(i);
          await sleep(run, rand(4000, 8000));
          setView(i, { pose: 'stand' });
          await sleep(run, 300);
        } else {
          await stroll(i);
        }
      }
    };

    // стартовая позиция — на дорожке, рядом
    const y0 = (rowsY[1] + rowsY[0]) / 2;
    pos[0].x.set(cx - LANE * s(y0)); pos[0].y.set(y0);
    pos[1].x.set(cx + LANE * s(y0)); pos[1].y.set(y0 + 3);

    start(run, async () => {
      let together = true;
      await sleep(run, 600);
      for (;;) {
        if (together) {
          await pairStep();
          if (chance(0.35)) together = false;
        } else {
          await Promise.all([soloSteps(0, Math.round(rand(1, 3))), soloSteps(1, Math.round(rand(1, 3)))]);
          // встречаются на дорожке и машут друг другу
          const y = rand(rowsY[1], rowsY[0]);
          await Promise.all([walkTo(0, cx - LANE * s(y), y, -1), walkTo(1, cx + LANE * s(y), y + 3, 1)]);
          setView(0, { facing: 1, bubble: '👋' });
          setView(1, { facing: -1 });
          await sleep(run, 1600);
          setView(0, { bubble: null });
          together = true;
        }
      }
    });
    return () => stop(run);
    // setView стабилен по смыслу; сценарий перезапускается только при смене раскладки
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, reduce]);

  const benchH = bench.w * 0.6;
  return (
    <>
      {/* скамейка: основание — по земле на bench.y (у рисунка земля на 62/66 высоты) */}
      <div style={{
        position: 'absolute', left: bench.x - bench.w / 2, top: bench.y - benchH * (62 / 66), width: bench.w,
        zIndex: groundZ(layout, bench.y), pointerEvents: 'none',
      }}>
        <DecorArt id="bench" width={bench.w} />
      </div>
      {PEOPLE.map((look, i) => (
        <Person key={i} look={look} view={views[i]} x={pos[i].x} y={pos[i].y} layout={layout} height={H0} phase={i} />
      ))}
    </>
  );
}

function Person({ look, view, x, y, layout, height, phase }: {
  look: Look;
  view: View;
  x: MotionValue<number>;
  y: MotionValue<number>;
  layout: ParkLayout;
  height: number;
  phase: number;
}) {
  const scale = useTransform(y, (v) => depthScale(layout, v));
  const zIndex = useTransform(y, (v) => groundZ(layout, v));
  const w = height * 0.5;
  return (
    <motion.div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, x, y, zIndex, pointerEvents: 'none' }}>
      <motion.div style={{ position: 'absolute', left: -w / 2, top: -height, width: w, height, scale, transformOrigin: '50% 100%' }}>
        <PersonArt look={look} pose={view.pose} facing={view.facing} phase={phase} />
        {view.bubble && (
          <motion.div
            key={view.bubble}
            initial={{ scale: 0, y: 6, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 16 }}
            style={{
              position: 'absolute', left: '50%', bottom: '100%', marginLeft: -15, marginBottom: 2,
              width: 30, height: 26, borderRadius: 13, background: 'rgba(255,255,255,.95)',
              boxShadow: '0 2px 6px rgba(0,0,0,.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16,
            }}
          >
            {view.bubble}
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}

/**
 * Человечек в три четверти, смотрит вправо (facing -1 — зеркально). viewBox 40×80, ступни на y=80.
 * Позы: шаг (ноги и руки качаются), стоит, показывает рукой вперёд-вверх, сидит.
 */
function PersonArt({ look: l, pose, facing, phase }: { look: Look; pose: Pose; facing: 1 | -1; phase: number }) {
  const sit = pose === 'sit';
  const walk = pose === 'walk';
  const swing = (amp: number) =>
    walk
      ? { animate: { rotate: [amp, -amp] }, transition: { duration: 0.42, repeat: Infinity, repeatType: 'mirror' as const, ease: 'easeInOut' as const, delay: phase * 0.1 } }
      : { animate: { rotate: 0 }, transition: { duration: 0.2 } };
  const hipY = sit ? 64 : 56;
  const legH = sit ? 13 : 21;
  const legFill = l.dress ? l.skin : l.bottom;
  const Leg = ({ x, amp }: { x: number; amp: number }) => (
    <motion.g {...swing(amp)} style={{ x, y: hipY, originX: '0px', originY: '0px' }}>
      <rect x={-2.2} y={0} width={4.4} height={legH} rx={2.2} fill={legFill} />
      <ellipse cx={1.3} cy={legH + 0.4} rx={3.4} ry={2} fill={l.shoes} />
    </motion.g>
  );
  const armRot = pose === 'point' ? -108 : sit ? -18 : 6;
  return (
    <svg viewBox="0 0 40 80" width="100%" height="100%" style={{ display: 'block', overflow: 'visible', transform: `scaleX(${facing})` }} aria-hidden>
      {/* тень */}
      <ellipse cx="20" cy="79.5" rx={sit ? 11 : 9} ry="2" fill="rgba(40,50,20,.22)" />
      <Leg x={17} amp={18} />
      <Leg x={23} amp={-18} />
      {sit && <rect x="13" y="59" width="14" height="7.5" rx="3.5" fill={l.dress ? l.top : l.bottom} />}
      <motion.g
        animate={walk ? { y: [0, -1.2, 0] } : { y: sit ? 8 : 0 }}
        transition={walk ? { duration: 0.42, repeat: Infinity, ease: 'easeInOut', delay: phase * 0.1 } : { duration: 0.25 }}
      >
        {/* дальняя рука */}
        <motion.g {...(walk ? swing(-16) : { animate: { rotate: sit ? 18 : -6 } })} style={{ x: 14, y: 33, originX: '0px', originY: '0px' }}>
          <rect x={-2} y={0} width={4} height={16} rx={2} fill={l.top} />
          <circle cx={0} cy={16.5} r={2.3} fill={l.skin} />
        </motion.g>
        {/* туловище */}
        {l.dress ? (
          <path d="M14 31 Q20 29 26 31 L30.5 58 Q20 61.5 9.5 58 Z" fill={l.top} />
        ) : (
          <>
            <path d="M13.5 48 L26.5 48 L26 57 L14 57 Z" fill={l.bottom} />
            <path d="M14 31 Q20 29 26 31 L27 50 Q20 52 13 50 Z" fill={l.top} />
          </>
        )}
        {/* голова */}
        <rect x="18" y="26.5" width="4.4" height="5" fill={l.skin} />
        {l.hairStyle === 'bun' && (
          <>
            <path d="M11.5 17 Q9.5 28 13.5 31 L15.5 20 Z" fill={l.hair} />
            <circle cx="13.5" cy="9.5" r="4.6" fill={l.hair} />
          </>
        )}
        <circle cx="20.5" cy="19" r="9.5" fill={l.skin} />
        {l.hairStyle === 'bun' ? (
          <path d="M11 19.5 Q10.5 8.5 21 8.5 Q30 9 30.2 16.5 Q25 12.5 18 14 Q14 15.5 13 22 Z" fill={l.hair} />
        ) : (
          <path d="M11.2 21 Q10.8 10 20 9.5 Q28 10 29.6 16 L27 15 Q20 13 14 16.5 Z" fill={l.hair} />
        )}
        {l.cap && (
          <>
            <path d="M11 15 Q11.5 6 21 6 Q29 6.5 29.8 13.5 Z" fill={l.cap} />
            <path d="M27 12.5 Q33.5 12.3 35 14.3 L28 14.8 Z" fill={l.cap} />
          </>
        )}
        <circle cx="24" cy="19.5" r="1.15" fill="#2B2220" />
        <circle cx="28.3" cy="19.5" r="1.15" fill="#2B2220" />
        <circle cx="27.6" cy="23" r="1.9" fill="#FF9C8A" opacity="0.5" />
        <path d="M25.3 24.3 Q26.9 25.6 28.4 24.3" stroke="#7A4A3A" strokeWidth="0.9" fill="none" strokeLinecap="round" />
        {/* ближняя рука: качается при ходьбе, поднимается, когда показывает на дерево */}
        <motion.g
          {...(walk ? swing(16) : { animate: { rotate: armRot }, transition: { type: 'spring' as const, stiffness: 300, damping: 18 } })}
          style={{ x: 26, y: 33, originX: '0px', originY: '0px' }}
        >
          <rect x={-2} y={0} width={4.2} height={16} rx={2.1} fill={l.top} />
          <circle cx={0.1} cy={16.6} r={2.4} fill={l.skin} />
          {pose === 'point' && <rect x={-0.6} y={17.5} width={1.6} height={4} rx={0.8} fill={l.skin} />}
        </motion.g>
      </motion.g>
    </svg>
  );
}
