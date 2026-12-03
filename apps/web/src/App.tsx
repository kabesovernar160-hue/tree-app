import { useCallback, useEffect, useState } from 'react';
import WebApp from '@twa-dev/sdk';
import type { TreeDto } from '@tree/shared';
import { api, ApiRequestError } from './api';
import { Tree } from './components/Tree';
import { HealthBar } from './components/HealthBar';
import { WaterButton } from './components/WaterButton';
import { Streak } from './components/Streak';

export function App() {
  const [tree, setTree] = useState<TreeDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [watering, setWatering] = useState(false);
  /** Разница серверного и локального времени, чтобы таймер не зависел от часов устройства */
  const [clockSkew, setClockSkew] = useState(0);

  const apply = (t: TreeDto) => {
    setTree(t);
    setClockSkew(new Date(t.serverTime).getTime() - Date.now());
  };

  const load = useCallback(() => {
    api.getTree().then(apply).catch((e) => setError(e instanceof ApiRequestError && e.status === 401
      ? 'Откройте приложение через Telegram-бота'
      : 'Не удалось загрузить дерево'));
  }, []);

  useEffect(load, [load]);

  const onWater = async () => {
    setWatering(true);
    try {
      apply(await api.water());
      WebApp.HapticFeedback?.notificationOccurred('success');
    } catch (e) {
      if (e instanceof ApiRequestError && e.status === 429) load();
      else setError('Не получилось полить, попробуйте ещё раз');
    } finally {
      setWatering(false);
    }
  };

  if (error) return <div className="screen center">{error}</div>;
  if (!tree) return <div className="screen center">Загрузка…</div>;

  return (
    <div className="screen">
      <header className="header">
        <h1>{tree.stageName}</h1>
        <Streak days={tree.streak} />
      </header>
      <Tree stage={tree.stage} health={tree.health} />
      <div className="progress">
        {tree.nextStageAt !== null
          ? `Рост: ${tree.growthPoints} / ${tree.nextStageAt}`
          : `Рост: ${tree.growthPoints} — максимальная стадия`}
      </div>
      <HealthBar value={tree.health} wilting={tree.wilting} />
      <WaterButton
        canWater={tree.canWater}
        nextWaterAt={tree.nextWaterAt}
        clockSkew={clockSkew}
        busy={watering}
        onWater={onWater}
        onReady={load}
      />
    </div>
  );
}
