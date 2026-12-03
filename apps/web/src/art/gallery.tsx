/**
 * Dev-галерея рисунков: npm run dev:web → http://localhost:5173/src/art/gallery.html
 * Сверху все стадии каждого вида (эталон, без seed), ниже — по 6 разных деревьев каждого вида
 * на одной стадии (seed 1..6), чтобы видеть индивидуальность.
 * ?water=20 — жажда, ?stage=5 — стадия для блока индивидуальности, ?anim=1 — кнопки «полить»/«вырасти»,
 * ?only=maple,moon — только эти виды, ?w=240 — ширина колонки стадий (крупно рассмотреть детали).
 */
import { useState } from 'react';
import ReactDOM from 'react-dom/client';
import { MAX_STAGE, SPECIES_LIST, STAGE_NAMES } from '@tree/shared';
import { TreeArt } from './TreeArt';

const params = new URLSearchParams(location.search);
const water = Number(params.get('water') ?? 100);
const varietyStage = Number(params.get('stage') ?? MAX_STAGE - 1);
const STAGES = Array.from({ length: MAX_STAGE + 1 }, (_, i) => i);
const SEEDS = [1, 2, 3, 4, 5, 6];
const only = params.get('only')?.split(',');
const LIST = only ? SPECIES_LIST.filter((s) => only.includes(s.id)) : SPECIES_LIST;
const COL = Number(params.get('w') ?? 96);

const row = { display: 'flex', alignItems: 'flex-end', gap: 4, borderBottom: '6px solid #8ED16F', marginBottom: 10 } as const;

function Gallery() {
  const [watering, setWatering] = useState(false);
  const [stage, setStage] = useState(2);
  return (
    <div style={{ padding: 12, fontFamily: 'sans-serif', fontSize: 11 }}>
      <div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
        {STAGES.map((st) => <div key={st} style={{ width: COL, textAlign: 'center' }}>{st}. {STAGE_NAMES[st]}</div>)}
      </div>
      {LIST.map((s) => (
        <div key={s.id} style={row}>
          {STAGES.map((st) => (
            <div key={st} style={{ width: COL, flexShrink: 0 }}>
              <TreeArt species={s.id} stage={st} water={water} swayPhase={st} />
            </div>
          ))}
        </div>
      ))}
      <h3>Разные деревья одного вида — стадия {varietyStage} «{STAGE_NAMES[varietyStage]}»</h3>
      {LIST.map((s) => (
        <div key={s.id} style={row}>
          {SEEDS.map((seed) => (
            <div key={seed} style={{ width: 128 }}>
              <TreeArt species={s.id} stage={varietyStage} water={water} swayPhase={seed} seed={seed} />
            </div>
          ))}
        </div>
      ))}
      {params.get('anim') && (
        <div>
          <button id="water" onClick={() => { setWatering(true); setTimeout(() => setWatering(false), 1200); }}>water</button>
          <button id="grow" onClick={() => setStage((x) => (x + 1) % (MAX_STAGE + 1))}>grow</button>
          <div style={{ width: 200 }}><TreeArt species="apple" stage={stage} watering={watering} seed={7} /></div>
        </div>
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(<Gallery />);
