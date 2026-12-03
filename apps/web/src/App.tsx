/**
 * ВРЕМЕННЫЙ тестовый экран — только в ветке preview/s2, для проверки бэкенда, рисунков и бота.
 * Настоящий интерфейс делает часть B (HANDOFF-2.md).
 */
import { useCallback, useEffect, useState } from 'react';
import WebApp from '@twa-dev/sdk';
import { SPECIES, SPECIES_LIST, type MeDto, type ParkDto, type SpeciesId, type TreeDto } from '@tree/shared';
import { api, ApiRequestError } from './api';
import { TreeArt } from './art/TreeArt';

function timeLeft(t: TreeDto, skew: number) {
  if (!t.nextWaterAt) return '';
  const s = Math.max(0, Math.ceil((new Date(t.nextWaterAt).getTime() - (Date.now() + skew)) / 1000));
  return `${Math.floor(s / 3600)}ч ${Math.floor((s % 3600) / 60)}м ${s % 60}с`;
}

export function App() {
  const [park, setPark] = useState<ParkDto | null>(null);
  const [me, setMe] = useState<MeDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null); // slotIndex
  const [watering, setWatering] = useState<number | null>(null);
  const [species, setSpecies] = useState<SpeciesId>('oak');
  const [name, setName] = useState('');
  const [skew, setSkew] = useState(0);
  const [, tick] = useState(0);

  const load = useCallback(async () => {
    try {
      const [p, m] = await Promise.all([api.park(), api.me()]);
      setPark(p);
      setMe(m);
      setSkew(new Date(p.serverTime).getTime() - Date.now());
      setError(null);
    } catch (e) {
      setError(e instanceof ApiRequestError && e.status === 401 ? 'Откройте приложение через бота' : 'Ошибка загрузки');
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [load]);

  if (error) return <div style={s.center}>{error} <button style={s.btn} onClick={load}>Повторить</button></div>;
  if (!park || !me) return <div style={s.center}>Загрузка…</div>;

  const bySlot = new Map(park.trees.map((t) => [t.slotIndex, t]));
  const tree = selected !== null ? bySlot.get(selected) : undefined;

  const water = async (t: TreeDto) => {
    WebApp.HapticFeedback?.impactOccurred('medium');
    setWatering(t.id);
    try {
      const res = await api.water(t.id);
      WebApp.HapticFeedback?.notificationOccurred('success');
      if (res.stageUp) WebApp.showAlert?.(`${t.name} выросло: ${res.stageName}!`);
    } catch (e) {
      if (!(e instanceof ApiRequestError && e.status === 429)) WebApp.showAlert?.('Не получилось полить');
    }
    setTimeout(() => setWatering(null), 1200);
    load();
  };

  const plant = async () => {
    if (selected === null) return;
    try {
      await api.plant({ species, name, slotIndex: selected });
      setName('');
      WebApp.HapticFeedback?.notificationOccurred('success');
      load();
    } catch (e) {
      WebApp.showAlert?.(e instanceof ApiRequestError ? e.message : 'Ошибка');
    }
  };

  return (
    <div style={s.page}>
      <div style={s.header}>
        <b>{me.firstName}</b>
        <span>🪙 {me.coins} · 🌳 {me.treesPlanted} · 🔥 {me.bestStreak}</span>
      </div>
      <div style={s.note}>Тестовая сборка: проверка бэкенда, рисунков и бота. Дизайн будет позже.</div>

      <div style={s.grid}>
        {Array.from({ length: park.maxSlots }, (_, i) => {
          const t = bySlot.get(i);
          return (
            <button key={i} style={{ ...s.slot, outline: selected === i ? '3px solid #4CB050' : 'none' }} onClick={() => setSelected(i)}>
              {t ? (
                <>
                  <TreeArt species={t.species} stage={t.stage} water={t.water} watering={watering === t.id} swayPhase={i} />
                  <div style={s.label}>{t.thirsty ? '🥀' : '💧'} {t.water}% · {t.name}</div>
                </>
              ) : (
                <div style={s.plus}>+</div>
              )}
            </button>
          );
        })}
      </div>

      {selected !== null && tree && (
        <div style={s.card}>
          <div style={{ width: 160, margin: '0 auto' }}>
            <TreeArt species={tree.species} stage={tree.stage} water={tree.water} watering={watering === tree.id} />
          </div>
          <h3 style={{ margin: '8px 0' }}>{SPECIES[tree.species].emoji} {tree.name}</h3>
          <div>{SPECIES[tree.species].title} · {tree.stageName}</div>
          <div>Рост: {tree.growthPoints}{tree.nextStageAt !== null ? ` / ${tree.nextStageAt}` : ' (макс.)'}</div>
          <div>Вода: {tree.water}%{tree.thirsty ? ' — хочет пить!' : ''}</div>
          <div>Streak: {tree.streak} (лучший {tree.bestStreak})</div>
          <div>Посажено: {new Date(tree.plantedAt).toLocaleDateString('ru-RU')}</div>
          <button style={{ ...s.btn, opacity: tree.canWater ? 1 : 0.5 }} disabled={!tree.canWater || watering !== null} onClick={() => water(tree)}>
            {tree.canWater ? '💧 Полить' : `Через ${timeLeft(tree, skew)}`}
          </button>
        </div>
      )}

      {selected !== null && !tree && (
        <div style={s.card}>
          <h3 style={{ marginTop: 0 }}>Посадить на участок {selected + 1}</h3>
          <div style={s.species}>
            {SPECIES_LIST.map((sp) => (
              <button key={sp.id} style={{ ...s.spBtn, outline: species === sp.id ? '3px solid #4CB050' : 'none' }} onClick={() => setSpecies(sp.id)}>
                <TreeArt species={sp.id} stage={4} />
                {sp.title}
              </button>
            ))}
          </div>
          <input style={s.input} placeholder="Имя дерева" maxLength={16} value={name} onChange={(e) => setName(e.target.value)} />
          <button style={s.btn} disabled={!name.trim()} onClick={plant}>🌱 Посадить</button>
        </div>
      )}
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { padding: 12, fontFamily: 'system-ui, sans-serif', background: '#FFF6E5', minHeight: '100vh', color: '#3B2F2A' },
  center: { padding: 40, textAlign: 'center', fontFamily: 'system-ui, sans-serif' },
  header: { display: 'flex', justifyContent: 'space-between', marginBottom: 6 },
  note: { fontSize: 12, color: '#8C7B6E', marginBottom: 10 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 },
  slot: { background: '#CDEBB5', border: 0, borderRadius: 16, padding: 6, minHeight: 140, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center' },
  label: { fontSize: 11, marginTop: 2, color: '#3B2F2A' },
  plus: { fontSize: 36, color: '#6BB54F', margin: 'auto' },
  card: { background: '#fff', borderRadius: 20, padding: 14, marginTop: 12, textAlign: 'center', lineHeight: 1.6 },
  btn: { marginTop: 10, width: '100%', padding: 14, border: 0, borderRadius: 14, background: '#4CB050', color: '#fff', fontSize: 16, fontWeight: 700 },
  species: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 },
  spBtn: { background: '#F4F9EE', border: 0, borderRadius: 12, padding: 4, fontSize: 12 },
  input: { width: '100%', boxSizing: 'border-box', padding: 12, borderRadius: 12, border: '1px solid #ddd', fontSize: 16, marginTop: 10 },
};
