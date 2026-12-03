import { useEffect, useState } from 'react';

export type TimeOfDay = 'morning' | 'day' | 'evening' | 'night';

/** Час-представитель каждой части суток — для #night и т. п. */
const HASH_HOUR: Record<string, number> = { morning: 8, day: 13, evening: 19, night: 23 };

/**
 * Для проверки: ?hour=22 в адресе подменяет час. Там, где query-строка не доходит
 * (например, страница-превью в рамке), то же самое через хеш: #morning, #day, #evening, #night.
 */
const forcedHour = (() => {
  const q = new URLSearchParams(location.search);
  const h = Number(q.get('hour'));
  if (q.has('hour') && Number.isFinite(h)) return h;
  return HASH_HOUR[location.hash.slice(1)] ?? null;
})();

export function timeOfDay(hour: number): TimeOfDay {
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'day';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

/** Часть суток по ЛОКАЛЬНОМУ времени пользователя; проверяется раз в минуту */
export function useTimeOfDay(): TimeOfDay {
  const get = () => timeOfDay(forcedHour ?? new Date().getHours());
  const [tod, setTod] = useState(get);
  useEffect(() => {
    const id = setInterval(() => setTod(get()), 60_000);
    return () => clearInterval(id);
  }, []);
  return tod;
}
