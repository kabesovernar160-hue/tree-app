/**
 * Панель разработчика (бета-тест). Открывается: Профиль → Настройки → Панель разработчика.
 * Видна, только если сервер включил DEV_TOOLS (MeDto.devTools).
 */
import { useEffect, useState } from 'react';
import WebApp from '@twa-dev/sdk';
import { SPECIES, type DevAction } from '@tree/shared';
import { TreeArt } from '../../art/TreeArt';
import { errorText, useStore } from '../../store';
import { haptic, inTelegram } from '../../telegram';
import { Sheet } from '../../ui/Sheet';
import css from './Dev.module.css';

export function DevPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { dev, park, me } = useStore();
  const [busy, setBusy] = useState<string | null>(null);
  const [log, setLog] = useState<string | null>(null);

  const run = async (key: string, action: DevAction, label: string) => {
    if (busy) return;
    setBusy(key);
    try {
      await dev(action);
      haptic.success();
      setLog(`✓ ${label}`);
    } catch (e) {
      haptic.error();
      setLog(`✗ ${errorText(e)}`);
    } finally {
      setBusy(null);
    }
  };

  // вне Telegram — подтверждение вторым нажатием: window.confirm в песочницах (превью, iframe) запрещён
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  const confirmReset = () => {
    const go = () => run('reset', { action: 'reset' }, 'Парк и монеты сброшены');
    if (inTelegram) WebApp.showConfirm('Удалить все деревья и обнулить монеты?', (ok) => ok && go());
    else if (armed) { setArmed(false); go(); }
    else { haptic.medium(); setArmed(true); }
  };

  const Btn = ({ k, action, label, children, tone }: { k: string; action: DevAction; label: string; children: React.ReactNode; tone?: 'danger' | 'coin' | 'water' }) => (
    <button className={css.btn} data-tone={tone} disabled={busy !== null} data-busy={busy === k} onClick={() => run(k, action, label)}>
      {children}
    </button>
  );

  return (
    <Sheet open={open} onClose={onClose} title="🛠 Панель разработчика">
      <div className={css.beta}>Бета-тест: действия меняют только твой парк. Баланс: <b>{me?.coins ?? 0} 🪙</b></div>

      <h3 className={css.h}>Монеты</h3>
      <div className={css.row}>
        <Btn k="c100" tone="coin" action={{ action: 'coins', amount: 100 }} label="+100 монет">+100</Btn>
        <Btn k="c1000" tone="coin" action={{ action: 'coins', amount: 1000 }} label="+1000 монет">+1000</Btn>
        <Btn k="c10k" tone="coin" action={{ action: 'coins', amount: 10000 }} label="+10000 монет">+10к</Btn>
        <Btn k="cm" action={{ action: 'coins', amount: -100 }} label="−100 монет">−100</Btn>
      </div>

      <h3 className={css.h}>Предметы и день</h3>
      <div className={css.row}>
        <Btn k="items" tone="coin" action={{ action: 'items' }} label="+5 удобрений, +2 щита">🎒 +5 удобр. +2 щита</Btn>
        <Btn k="newday" tone="water" action={{ action: 'newday' }} label="Новый день: подарок и задания доступны">🌅 Новый день</Btn>
      </div>

      <h3 className={css.h}>Перемотать время</h3>
      <div className={css.note}>Как будто прошло N часов: падает вода, капают монеты, проходит кулдаун.</div>
      <div className={css.row}>
        {[1, 8, 24, 48].map((h) => (
          <Btn key={h} k={`s${h}`} tone="water" action={{ action: 'skip', hours: h }} label={`Прошло ${h} ч`}>+{h} ч</Btn>
        ))}
      </div>

      <h3 className={css.h}>Деревья</h3>
      {!park?.trees.length && <div className={css.note}>В парке пока нет деревьев.</div>}
      {park?.trees.map((t) => (
        <div key={t.id} className={css.tree}>
          <div className={css.treeArt}><TreeArt species={t.species} stage={t.stage} water={t.water} seed={t.id} /></div>
          <div className={css.treeInfo}>
            <b>{t.name}</b>
            <span>{SPECIES[t.species].title} · ст. {t.stage + 1} · 💧{t.water}% · {t.canWater ? 'можно полить' : 'кулдаун'}</span>
            <div className={css.row}>
              <Btn k={`r${t.id}`} tone="water" action={{ action: 'ready', treeId: t.id }} label={`${t.name}: можно поливать`}>⏭ Кулдаун</Btn>
              <Btn k={`g${t.id}`} action={{ action: 'grow', treeId: t.id }} label={`${t.name}: +1 стадия`}>🌱 +стадия</Btn>
              <Btn k={`t${t.id}`} tone="danger" action={{ action: 'thirsty', treeId: t.id }} label={`${t.name}: засушено`}>🥀 Засушить</Btn>
            </div>
          </div>
        </div>
      ))}

      <h3 className={css.h}>Опасная зона</h3>
      <button className={css.btn} data-tone="danger" data-wide disabled={busy !== null} onClick={confirmReset}>
        {armed ? 'Точно? Нажми ещё раз — всё удалится' : 'Сбросить всё (как новый игрок)'}
      </button>

      {log && <div className={css.log}>{log}</div>}
    </Sheet>
  );
}
