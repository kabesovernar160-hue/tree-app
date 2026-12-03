import { motion } from 'framer-motion';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { DECOR_IDS, type DecorId, type TreeDto } from '@tree/shared';
import { useTimeOfDay } from '../../hooks/useTimeOfDay';
import { Birds } from '../../scene/Birds';
import { Critters } from '../../scene/Critters';
import { DecorArt, FenceRow } from '../../scene/Decor';
import { Hills } from '../../scene/Hills';
import { Lawn } from '../../scene/Lawn';
import { SCENE } from '../../scene/palette';
import { Sky } from '../../scene/Sky';
import { Strollers } from '../../scene/Strollers';
import { useStore } from '../../store';
import { Skeleton } from '../../ui/Skeleton';
import { parkLayout, type ParkLayout } from './layout';
import css from './Park.module.css';
import { PlantSheet } from './PlantSheet';
import { EmptySlot, SlotTag, TreeSlot } from './Slot';

/** Отступы под шапку и tab bar (без safe area — её добавляем из CSS-переменных) */
const TOP = 64;
const BOTTOM = 96;

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0, top: 0, bottom: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // safe area — через «щупы» высотой var(--safe-top) / var(--safe-bottom)
    const probe = (v: string) => {
      const d = document.createElement('div');
      d.style.cssText = `position:absolute;visibility:hidden;height:var(${v})`;
      el.appendChild(d);
      const h = d.offsetHeight;
      d.remove();
      return h;
    };
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight, top: TOP + probe('--safe-top'), bottom: BOTTOM + probe('--safe-bottom') });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

export function ParkScreen({ onOpenTree }: { onOpenTree: (id: number) => void }) {
  const { park, me } = useStore();
  const tod = useTimeOfDay();
  const pal = SCENE[tod];
  const night = tod === 'night';
  const [ref, size] = useSize<HTMLDivElement>();
  const [plantSlot, setPlantSlot] = useState<number | null>(null);
  const [justPlanted, setJustPlanted] = useState<number | null>(null);

  const maxSlots = park?.maxSlots ?? 6;
  const layout = useMemo(
    () => (size.w ? parkLayout(size.w, size.h, size.top, size.bottom, maxSlots) : null),
    [size.w, size.h, size.top, size.bottom, maxSlots],
  );
  const bySlot = new Map<number, TreeDto>(park?.trees.map((t) => [t.slotIndex, t]) ?? []);
  const decor = new Set<DecorId>(me?.decor ?? []);

  return (
    <div ref={ref} className={css.park}>
      <div className={css.sky}><Sky tod={tod} /></div>
      {layout && (
        <>
          <div className={css.hills} style={{ top: layout.horizonY - 130, height: 140 }}><Hills tod={tod} height={140} /></div>
          <Lawn width={layout.width} height={layout.height} horizonY={layout.horizonY} pathHalf={layout.pathHalf}
            rowsY={layout.rowsY} pal={pal} night={night} />
          <DecorLayer layout={layout} owned={decor} lit={tod === 'evening' || night} night={night} />

          {park ? (
            <>
              {Array.from({ length: maxSlots }, (_, i) => {
                const t = bySlot.get(i);
                const pos = layout.slots[i];
                return t
                  ? <TreeSlot key={`t${t.id}`} tree={t} pos={pos} justPlanted={justPlanted === t.id} onOpen={() => onOpenTree(t.id)} />
                  : <EmptySlot key={`e${i}`} pos={pos} onPlant={() => setPlantSlot(i)} />;
              })}
              {Array.from({ length: maxSlots }, (_, i) => {
                const t = bySlot.get(i) ?? null;
                return <SlotTag key={`g${i}`} tree={t} pos={layout.slots[i]} onClick={() => (t ? onOpenTree(t.id) : setPlantSlot(i))} />;
              })}
              {/* жизнь сада: прохожие и птицы (рисуются после деревьев — при равном z-index впереди) */}
              <Strollers layout={layout} trees={park.trees} />
              <Birds layout={layout} trees={park.trees} night={night} />
              {park.trees.length === 0 && (
                <motion.div className={css.hint} style={{ top: layout.slots[0].y - layout.slots[0].artW * 0.75 }}
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                  Нажми на грядку — посадим первое дерево 🌱
                </motion.div>
              )}
            </>
          ) : (
            layout.slots.map((p, i) => (
              <Skeleton key={i} w={p.artW * 0.7} h={p.artW * 0.8} r={p.artW * 0.35}
                style={{ position: 'absolute', left: p.x - p.artW * 0.35, top: p.y - p.artW * 0.8, opacity: 0.6, zIndex: 5 }} />
            ))
          )}
          <Critters tod={tod} area={{ left: 0, top: layout.horizonY, width: layout.width, height: layout.rowsY[0] - layout.horizonY }} />
        </>
      )}

      <div className={css.tint} style={{ background: pal.tint }} />

      <PlantSheet
        slotIndex={plantSlot}
        onClose={() => setPlantSlot(null)}
        onPlanted={(t) => { setPlantSlot(null); setJustPlanted(t.id); }}
      />
    </div>
  );
}

/** Купленный декор на своих местах (за деревьями) */
function DecorLayer({ layout, owned, lit, night }: { layout: ParkLayout; owned: Set<DecorId>; lit: boolean; night: boolean }) {
  const dim = night ? 'brightness(.62) saturate(.75)' : undefined;
  const { width: W, horizonY: hy, rowsY, pathHalf } = layout;
  const midBack = (rowsY[1] + rowsY[2]) / 2;
  const midFront = (rowsY[0] + rowsY[1]) / 2;
  // [x центра, y основания, ширина, z]
  const place: Record<DecorId, [number, number, number, number]> = {
    fence: [0, 0, 0, 4],
    birdhouse: [W * 0.075, hy + 24, 30, 4],
    bench: [W / 2, hy + 18, Math.min(64, W * 0.17), 4],
    pond: [W * 0.94, midBack + 18, W * 0.3, 4],
    flowers: [W * 0.06, midBack + 14, W * 0.22, 4],
    lantern: [W / 2 + pathHalf(midFront) + 12, midFront + 14, 22, 6],
    mushrooms: [W * 0.94, midFront + 12, 40, 6],
  };
  return (
    <>
      {owned.has('fence') && (
        <div style={{ position: 'absolute', left: 0, top: hy - 14, zIndex: 4, pointerEvents: 'none', filter: dim }}><FenceRow width={W} height={30} /></div>
      )}
      {lit && owned.has('lantern') && (() => {
        // свет фонаря — поверх ночной тонировки
        const [x, y] = place.lantern;
        return (
          <motion.div animate={{ opacity: [0.75, 1, 0.75] }} transition={{ duration: 2.6, repeat: Infinity }}
            style={{
              position: 'absolute', left: x - 70, top: y - 50 - 70, width: 140, height: 140, borderRadius: '50%', zIndex: 13,
              pointerEvents: 'none', mixBlendMode: 'screen',
              background: 'radial-gradient(circle, rgba(255,220,130,.75) 0%, rgba(255,200,100,.25) 35%, rgba(255,200,100,0) 70%)',
            }} />
        );
      })()}
      {DECOR_IDS.filter((id) => id !== 'fence' && owned.has(id)).map((id) => {
        const [x, y, w, z] = place[id];
        return (
          <motion.div key={id} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16 }}
            style={{ position: 'absolute', left: x - w / 2, bottom: layout.height - y, width: w, zIndex: z, pointerEvents: 'none', transformOrigin: '50% 100%', filter: id === 'lantern' ? undefined : dim }}>
            <DecorArt id={id} width={w} lit={lit} />
          </motion.div>
        );
      })}
    </>
  );
}
