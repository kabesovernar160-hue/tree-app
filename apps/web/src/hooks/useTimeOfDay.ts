import { useEffect, useState } from 'react';

export type TimeOfDay = 'morning' | 'day' | 'evening' | 'night';

/** Для проверки: ?hour=22 в адресе подменяет час */
const forcedHour = (() => {
  const h = Number(new URLSearchParams(location.search).get('hour'));
  return Number.isFinite(h) && new URLSearchParams(location.search).has('hour') ? h : null;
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
