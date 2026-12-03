/**
 * Птицы сада: прилетают из-за края экрана, порхают по дугам, садятся на кроны деревьев
 * (с саженца и выше, только на напоенные), сидят, оглядываются и клюют, потом улетают. Ночью спят — их нет.
 * Только transform/opacity, pointer-events: none — деревья остаются нажимаемыми.
 */
import { motion, useMotionValue, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import type { TreeDto } from '@tree/shared';
import { treeTopFraction } from '../art/TreeArt';
import { ROW_Z, TAG_H, type ParkLayout } from '../screens/park/layout';
import { chance, check, newRun, pick, rand, sleep, start, stop, tween, type Run } from './script';

interface Plumage { body: string; belly: string; wing: string; head: string }

/** Синица, воробей, зарянка */
const BIRDS: Plumage[] = [
  { body: '#5B9BD5', belly: '#FFD84D', wing: '#3D6FA8', head: '#2E3A4A' },
  { body: '#A57A55', belly: '#E8D4B8', wing: '#7A5536', head: '#8A6243' },
  { body: '#8E7A68', belly: '#F07C4A', wing: '#6B5A4B', head: '#8E7A68' },
];

const FLY_Z = 11;
const SIZE = 24;
/** Скорость полёта, px/с */
const SPEED = 95;
/** С какой стадии на дерево можно сесть */
const PERCH_FROM_STAGE = 3;

type Pose = 'fly' | 'glide' | 'perch' | 'peck';

interface Perch { treeId: number; x: number; y: number; z: number; scale: number }

export function Birds({ layout, trees, night }: { layout: ParkLayout; trees: TreeDto[]; night: boolean }) {
  const reduce = useReducedMotion();
  // деревья меняются после каждого полива — сценарии читают свежие через ref и не перезапускаются
  const treesRef = useRef(trees);
  treesRef.current = trees;
  const busy = useRef(new Set<number>());
  if (reduce || night) return null;
  return (
    <>
      {BIRDS.map((p, i) => (
        <Bird key={i} index={i} plumage={p} layout={layout} treesRef={treesRef} busy={busy.current} />
      ))}
    </>
  );
}

function perchFor(layout: ParkLayout, t: TreeDto): Perch | null {
  const pos = layout.slots[t.slotIndex];
  // на дерево, которое хочет пить, не садятся: там висит плашка «Пить!», и её не должно закрывать
  if (!pos || t.stage < PERCH_FROM_STAGE || t.thirsty) return null;
  const artH = pos.artW * 1.2;
  const top = pos.y - artH * treeTopFraction(t.species, t.stage, t.id);
  // ель — на самую макушку, остальные — на край кроны чуть сбоку
  let dx = t.species === 'spruce' ? rand(-0.03, 0.03) * pos.artW : rand(-0.16, 0.16) * pos.artW;
  let y = top + artH * 0.035 + Math.abs(dx) * 0.3;
  // у большого дерева макушка может уйти под табличку дальнего ряда — тогда садимся на внешний край кроны
  const nextRowY = layout.rowsY[pos.row + 1];
  if (nextRowY !== undefined && y < nextRowY + TAG_H + 8) {
    if (t.species === 'spruce') return null; // у ели сбоку не сядешь — это треугольник
    y = nextRowY + TAG_H + 8;
    dx = (pos.x < layout.width / 2 ? -1 : 1) * pos.artW * rand(0.26, 0.32);
  }
  return {
    treeId: t.id,
    x: pos.x + dx,
    y,
    z: ROW_Z[pos.row] + 1,
    scale: [1, 0.86, 0.72][pos.row],
  };
}

function Bird({ index, plumage, layout, treesRef, busy }: {
  index: number;
  plumage: Plumage;
  layout: ParkLayout;
  treesRef: React.MutableRefObject<TreeDto[]>;
  busy: Set<number>;
}) {
  const x = useMotionValue(-40);
  const y = useMotionValue(layout.horizonY - 100);
  const scale = useMotionValue(1);
  const [pose, setPose] = useState<Pose>('fly');
  const [facing, setFacing] = useState<1 | -1>(1);
  const [z, setZ] = useState(FLY_Z);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const run = newRun();
    const W = layout.width;
    const skyTop = Math.max(70, layout.horizonY - 170);
    const airLow = layout.rowsY[1] - 40;
    const airPoint = () => ({ x: rand(0.08, 0.92) * W, y: rand(skyTop, airLow) });

    /** Полёт дугой: x плавно, y через верхнюю точку */
    const flyTo = async (tx: number, ty: number, glide = false) => {
      const fx = x.get();
      const fy = y.get();
      const dist = Math.hypot(tx - fx, ty - fy);
      if (Math.abs(tx - fx) > 2) setFacing(tx > fx ? 1 : -1);
      setPose(glide ? 'glide' : 'fly');
      const duration = Math.max(0.5, Math.min(4.5, dist / SPEED));
      const arc = Math.min(60, dist * 0.18);
      await Promise.all([
        tween(run, x, tx, { duration, ease: 'easeInOut' }),
        tween(run, y, [fy, Math.min(fy, ty) - arc, ty], { duration, ease: 'easeInOut', times: [0, 0.5, 1] }),
      ]);
    };

    // направление последнего движения — чтобы подлёт и взлёт шли «по ходу»
    let facingNow: 1 | -1 = 1;
    const facingSign = () => facingNow;

    const sit = async (p: Perch) => {
      busy.add(p.treeId);
      try {
        // подлетаем сверху и планируем на ветку
        await flyTo(p.x - facingSign() * 36, p.y - 44);
        setZ(p.z);
        await Promise.all([flyTo(p.x, p.y, true), tween(run, scale, p.scale, { duration: 0.6 })]);
        setPose('perch');
        const until = Date.now() + rand(4000, 9000);
        while (Date.now() < until) {
          await sleep(run, rand(700, 1800));
          if (chance(0.45)) {
            setPose('peck');
            await sleep(run, 650);
            setPose('perch');
          } else if (chance(0.5)) {
            setFacing((f) => (f === 1 ? -1 : 1)); // оглядывается
          }
        }
        // взлёт: подпрыгнуть и вверх
        setPose('fly');
        setZ(FLY_Z);
        await Promise.all([flyTo(x.get() + facingSign() * 30, y.get() - 40), tween(run, scale, 1, { duration: 0.5 })]);
      } finally {
        busy.delete(p.treeId);
      }
    };

    start(run, async () => {
      await sleep(run, index * 2500 + rand(500, 2500));
      for (;;) {
        // влетаем с случайного края
        const fromLeft = chance(0.5);
        x.set(fromLeft ? -30 : W + 30);
        y.set(rand(skyTop, layout.horizonY));
        scale.set(1);
        setZ(FLY_Z);
        setVisible(true);
        const visits = Math.round(rand(2, 5));
        for (let v = 0; v < visits; v++) {
          check(run);
          const free = treesRef.current
            .filter((t) => !busy.has(t.id))
            .map((t) => perchFor(layout, t))
            .filter((p): p is Perch => p !== null);
          if (free.length && chance(0.7)) {
            await sit(pick(free));
          } else {
            const a = airPoint();
            await flyTo(a.x, a.y);
          }
        }
        // улетаем за край и пропадаем на время
        const toLeft = x.get() < W / 2;
        await flyTo(toLeft ? -40 : W + 40, rand(skyTop - 40, layout.horizonY - 40));
        setVisible(false);
        await sleep(run, rand(4000, 12000));
      }
    });

    const unsub = x.on('change', (v) => {
      const prev = x.getPrevious() ?? v;
      if (Math.abs(v - prev) > 0.5) facingNow = v > prev ? 1 : -1;
    });
    return () => {
      unsub();
      stop(run);
      busy.clear();
    };
  }, [layout, index, x, y, scale, treesRef, busy]);

  if (!visible) return null;
  return (
    <motion.div
      style={{ position: 'absolute', left: 0, top: 0, x, y, zIndex: z, pointerEvents: 'none', width: 0, height: 0 }}
    >
      <motion.div style={{ scale, position: 'absolute', left: -SIZE / 2, top: -SIZE * 0.9, width: SIZE, transformOrigin: '50% 90%' }}>
        <BirdArt plumage={plumage} pose={pose} facing={facing} phase={index} />
      </motion.div>
    </motion.div>
  );
}

/** Птичка в профиль, смотрит вправо (facing -1 — зеркально) */
function BirdArt({ plumage: p, pose, facing, phase }: { plumage: Plumage; pose: Pose; facing: 1 | -1; phase: number }) {
  const flying = pose === 'fly' || pose === 'glide';
  return (
    <svg viewBox="0 0 24 22" width={SIZE} style={{ display: 'block', overflow: 'visible', transform: `scaleX(${facing})` }} aria-hidden>
      {/* лапки — только сидя */}
      {!flying && <path d="M10.5 17 L10 20.5 M13 17 L13.5 20.5" stroke="#6B4A2E" strokeWidth="1.1" strokeLinecap="round" />}
      {/* хвост */}
      <path d="M5 12 L0.5 9.5 L1.5 14.5 Z" fill={p.wing} />
      {/* тело */}
      <ellipse cx="11" cy="12.5" rx="7" ry="5.2" fill={p.body} />
      <ellipse cx="12.5" cy="14.3" rx="4.6" ry="3" fill={p.belly} />
      {/* голова: клюёт — наклоняется вперёд-вниз */}
      <motion.g
        animate={pose === 'peck' ? { rotate: [0, 28, 0, 24, 0] } : { rotate: 0 }}
        transition={{ duration: 0.6 }}
        style={{ originX: '14px', originY: '10px' }}
      >
        <circle cx="16.5" cy="7.8" r="3.6" fill={p.head} />
        <path d="M19.6 7.2 L23 8.2 L19.6 9.2 Z" fill="#F2A33A" />
        <circle cx="17.6" cy="7" r="0.9" fill="#1E1E1E" />
        <circle cx="17.9" cy="6.7" r="0.3" fill="#fff" />
      </motion.g>
      {/* крыло: в полёте машет, в планировании раскрыто, сидя — сложено */}
      <motion.path
        d="M7 11 Q11 4 15 10 Q11 13 7 11 Z"
        fill={p.wing}
        animate={pose === 'fly' ? { scaleY: [1, -0.9, 1] } : { scaleY: flying ? 0.7 : 1 }}
        transition={pose === 'fly' ? { duration: 0.22, repeat: Infinity, delay: phase * 0.07 } : { duration: 0.2 }}
        style={{ originX: '11px', originY: '11px' }}
      />
    </svg>
  );
}

