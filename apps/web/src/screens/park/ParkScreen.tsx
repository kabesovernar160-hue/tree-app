import { useEffect, useRef, useState } from 'react';
import type { TreeDto } from '@tree/shared';
import { useTimeOfDay } from '../../hooks/useTimeOfDay';
import { Hills } from '../../scene/Hills';
import { SCENE } from '../../scene/palette';
import { Sky } from '../../scene/Sky';
import { useStore } from '../../store';
import { Skeleton } from '../../ui/Skeleton';
import { DropIcon } from '../../ui/icons';
import css from './Park.module.css';
import { PlantSheet } from './PlantSheet';
import { EmptySlot, TreeSlot } from './Slot';

function plural(n: number, [one, few, many]: [string, string, string]) {
  const m10 = n % 10, m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
}

export function ParkScreen({ onOpenTree }: { onOpenTree: (id: number) => void }) {
  const { park } = useStore();
  const tod = useTimeOfDay();
  const pal = SCENE[tod];
  const [plantSlot, setPlantSlot] = useState<number | null>(null);
  const [justPlanted, setJustPlanted] = useState<number | null>(null);
  const [active, setActive] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    setActive(Math.round(el.scrollLeft / 206));
  };

  // При первом показе — прокрутить к первому дереву, которое хочет пить
  useEffect(() => {
    if (!park || !scroller.current) return;
    const thirsty = park.trees.find((t) => t.thirsty);
    if (thirsty) scroller.current.scrollTo({ left: thirsty.slotIndex * 206, behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(park)]);

  const thirstyCount = park?.trees.filter((t) => t.thirsty).length ?? 0;
  const canWater = park?.trees.filter((t) => t.canWater).length ?? 0;
  const bySlot = new Map<number, TreeDto>(park?.trees.map((t) => [t.slotIndex, t]) ?? []);

  let status: { text: string; alert: boolean } | null = null;
  if (park) {
    if (park.trees.length === 0) status = { text: 'Посади первое дерево 🌱', alert: false };
    else if (thirstyCount) status = { text: `${thirstyCount} ${plural(thirstyCount, ['дерево хочет', 'дерева хотят', 'деревьев хотят'])} пить`, alert: true };
    else if (canWater) status = { text: `Можно полить: ${canWater}`, alert: false };
    else status = { text: 'Все деревья довольны 🌿', alert: false };
  }

  return (
    <div className={css.park}>
      <div className={css.sky}><Sky tod={tod} /></div>
      <div className={css.hills}><Hills tod={tod} height={150} /></div>
      <div className={css.ground} style={{ background: `linear-gradient(180deg, ${pal.grass} 0%, ${pal.grassDark} 100%)` }}>
        <GrassDecor />
      </div>

      {status && (
        <div className={css.status} data-alert={status.alert}>
          {status.alert && <DropIcon size={18} level={0.3} style={{ color: '#fff' }} />}
          {status.text}
        </div>
      )}

      {park ? (
        <>
          <div ref={scroller} className={`${css.scroller} no-scrollbar`} onScroll={onScroll}>
            {Array.from({ length: park.maxSlots }, (_, i) => {
              const t = bySlot.get(i);
              return t ? (
                <TreeSlot key={`t${t.id}`} tree={t} justPlanted={justPlanted === t.id} onOpen={() => onOpenTree(t.id)} />
              ) : (
                <EmptySlot key={`e${i}`} index={i} onPlant={() => setPlantSlot(i)} />
              );
            })}
          </div>
          <div className={css.dots}>
            {Array.from({ length: park.maxSlots }, (_, i) => <div key={i} className={css.dot} data-on={i === active} />)}
          </div>
        </>
      ) : (
        <div className={css.scroller} style={{ gap: 18 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ flex: 'none', width: 140, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <Skeleton w={110} h={150} r={55} style={{ opacity: 0.8 }} />
              <Skeleton w={140} h={30} r={16} />
              <Skeleton w={90} h={36} r={14} />
            </div>
          ))}
        </div>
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

/** Цветочки и кустики на газоне — статичны, задают глубину */
function GrassDecor() {
  const items = [
    { x: '6%', y: '18%', c: '#FFD166' }, { x: '88%', y: '12%', c: '#FF8FA3' }, { x: '30%', y: '70%', c: '#FFFFFF' },
    { x: '72%', y: '62%', c: '#FFD166' }, { x: '50%', y: '30%', c: '#C3A6FF' }, { x: '15%', y: '52%', c: '#FF8FA3' },
  ];
  return (
    <>
      {items.map((f, i) => (
        <svg key={i} width="16" height="16" viewBox="0 0 16 16" style={{ position: 'absolute', left: f.x, top: f.y }} aria-hidden>
          {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="8" cy="4.5" rx="2.6" ry="3.4" fill={f.c} transform={`rotate(${r} 8 8)`} />)}
          <circle cx="8" cy="8" r="2.2" fill="#FFB347" />
        </svg>
      ))}
      {[{ x: '3%', y: '35%' }, { x: '82%', y: '40%' }, { x: '40%', y: '85%' }].map((t, i) => (
        <svg key={`g${i}`} width="26" height="16" viewBox="0 0 26 16" style={{ position: 'absolute', left: t.x, top: t.y, opacity: 0.6 }} aria-hidden>
          <path d="M4 16 Q4 6 1 2 M10 16 Q10 4 12 0 M16 16 Q17 7 21 3 M22 16 Q22 10 25 7" stroke="rgba(30,70,20,.45)" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      ))}
    </>
  );
}
