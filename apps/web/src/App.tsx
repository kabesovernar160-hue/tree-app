/**
 * ВРЕМЕННЫЙ экран-заглушка (контракт этапа 2). Часть B заменяет его оболочкой приложения.
 * Показывает, что API/мок и TreeArt работают.
 */
import { useEffect, useState } from 'react';
import type { ParkDto } from '@tree/shared';
import { api } from './api';
import { TreeArt } from './art/TreeArt';

export function App() {
  const [park, setPark] = useState<ParkDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api.park().then(setPark).catch((e: Error) => setError(e.message));
  }, []);
  if (error) return <p>Ошибка: {error}</p>;
  if (!park) return <p>Загрузка…</p>;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: 16 }}>
      {park.trees.map((t) => (
        <div key={t.id} style={{ width: 100, textAlign: 'center' }}>
          <TreeArt species={t.species} stage={t.stage} water={t.water} />
          {t.name} · {t.water}%
        </div>
      ))}
    </div>
  );
}
