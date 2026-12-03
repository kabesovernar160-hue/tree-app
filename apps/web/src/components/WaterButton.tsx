import { useEffect, useState } from 'react';

interface Props {
  canWater: boolean;
  nextWaterAt: string | null;
  clockSkew: number;
  busy: boolean;
  onWater: () => void;
  /** Вызывается, когда таймер дошёл до нуля — перезапрашиваем состояние у сервера */
  onReady: () => void;
}

function format(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, '0')).join(':');
}

export function WaterButton({ canWater, nextWaterAt, clockSkew, busy, onWater, onReady }: Props) {
  const [now, setNow] = useState(() => Date.now() + clockSkew);

  useEffect(() => {
    if (canWater || !nextWaterAt) return;
    const target = new Date(nextWaterAt).getTime();
    const tick = () => {
      const t = Date.now() + clockSkew;
      setNow(t);
      if (t >= target) {
        clearInterval(id);
        onReady();
      }
    };
    const id = setInterval(tick, 1000);
    // Сразу обновляем «сейчас», иначе первую секунду после полива таймер считается от времени монтирования
    tick();
    return () => clearInterval(id);
  }, [canWater, nextWaterAt, clockSkew, onReady]);

  if (canWater) {
    return (
      <button className="water-btn" disabled={busy} onClick={onWater}>
        {busy ? 'Поливаем…' : '💧 Полить'}
      </button>
    );
  }
  const left = nextWaterAt ? new Date(nextWaterAt).getTime() - now : 0;
  return (
    <button className="water-btn" disabled>
      Следующий полив через {format(left)}
    </button>
  );
}
