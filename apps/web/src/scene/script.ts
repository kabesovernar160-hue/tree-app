/**
 * Маленький движок «сценариев» для живности сада: асинхронные циклы поведения
 * (лететь → сесть → посидеть → улететь), которые корректно останавливаются при размонтировании.
 */
import { animate, type AnimationPlaybackControls, type MotionValue } from 'framer-motion';

export class Stopped extends Error {}

export interface Run {
  stopped: boolean;
  /** Текущие анимации — останавливаются при stop() */
  controls: Set<AnimationPlaybackControls>;
}

export function newRun(): Run {
  return { stopped: false, controls: new Set() };
}

export function stop(run: Run) {
  run.stopped = true;
  run.controls.forEach((c) => c.stop());
  run.controls.clear();
}

/** Бросает Stopped, если сценарий остановлен — так циклы выходят без проверок на каждом шаге */
export function check(run: Run) {
  if (run.stopped) throw new Stopped();
}

export function sleep(run: Run, ms: number): Promise<void> {
  check(run);
  // после остановки таймер просто доработает и отклонит промис — цикл выйдет
  return new Promise((resolve, reject) => {
    setTimeout(() => (run.stopped ? reject(new Stopped()) : resolve()), ms);
  });
}

/** Анимирует motion value и ждёт окончания */
export async function tween(
  run: Run,
  value: MotionValue<number>,
  to: number | number[],
  opts: { duration: number; ease?: 'linear' | 'easeIn' | 'easeOut' | 'easeInOut'; times?: number[] },
): Promise<void> {
  check(run);
  const c = animate(value, to, { duration: opts.duration, ease: opts.ease ?? 'linear', times: opts.times });
  run.controls.add(c);
  try {
    await c;
  } finally {
    run.controls.delete(c);
  }
  check(run);
}

/** Запуск сценария: ошибки остановки глотаем, остальные — в консоль */
export function start(run: Run, script: () => Promise<void>) {
  script().catch((e) => {
    if (!(e instanceof Stopped)) console.error('scene script failed', e);
  });
}

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const chance = (p: number) => Math.random() < p;
export function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
