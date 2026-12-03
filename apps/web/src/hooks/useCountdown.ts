import { useEffect, useState } from 'react';

/** Оставшиеся мс до target (ISO) с поправкой на серверное время; тикает раз в секунду */
export function useCountdown(target: string | null, skew: number, onDone?: () => void): number {
  const calc = () => (target ? Math.max(0, new Date(target).getTime() - (Date.now() + skew)) : 0);
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    setLeft(calc());
    if (!target) return;
    const id = setInterval(() => {
      const l = calc();
      setLeft(l);
      if (l <= 0) {
        clearInterval(id);
        onDone?.();
      }
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, skew]);
  return left;
}

export function formatCountdown(ms: number): string {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}
