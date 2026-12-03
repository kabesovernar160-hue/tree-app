/**
 * Dev-галерея рисунков: npm run dev:web → http://localhost:5173/src/art/gallery.html
 * ?water=20 — жажда, ?anim=1 — кнопки «полить»/«вырасти» для проверки анимаций.
 */
import { useState } from 'react';
import ReactDOM from 'react-dom/client';
import { SPECIES_LIST } from '@tree/shared';
import { TreeArt } from './TreeArt';

const params = new URLSearchParams(location.search);
const water = Number(params.get('water') ?? 100);

function Gallery() {
  const [watering, setWatering] = useState(false);
  const [stage, setStage] = useState(2);
  return (
    <div style={{ padding: 12 }}>
      {SPECIES_LIST.map((s) => (
        <div key={s.id} style={{ display: 'flex', alignItems: 'flex-end', gap: 8, borderBottom: '6px solid #8ED16F', marginBottom: 12 }}>
          {[0, 1, 2, 3, 4].map((st) => (
            <div key={st} style={{ width: 120 }}>
              <TreeArt species={s.id} stage={st} water={water} swayPhase={st} />
            </div>
          ))}
        </div>
      ))}
      {params.get('anim') && (
        <div>
          <button id="water" onClick={() => { setWatering(true); setTimeout(() => setWatering(false), 1200); }}>water</button>
          <button id="grow" onClick={() => setStage((x) => (x + 1) % 5)}>grow</button>
          <div style={{ width: 200 }}><TreeArt species="apple" stage={stage} watering={watering} /></div>
        </div>
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(<Gallery />);
