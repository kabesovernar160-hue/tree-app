import { describe, expect, it } from 'vitest';
import { dailyState, earningWindowHours, incomeBetween, incomeMultiplier, incomePerHourNow, premiumSeedPrice, seedPrice } from './economy';
import { questsFor } from './quests';
import type { TreeRecord } from './tree';

const H = 3_600_000;
const t0 = new Date('2026-02-01T00:00:00Z');
const at = (h: number) => new Date(t0.getTime() + h * H);
const tree = (points: number): TreeRecord => ({
  growthPoints: points, lastWateredAt: t0, streak: 1, bestStreak: 1, lastStreakDate: '2026-02-01', createdAt: t0,
});

describe('economy', () => {
  it('first tree is free, then species price', () => {
    expect(seedPrice('sakura', 0)).toBe(0);
    expect(seedPrice('sakura', 1)).toBe(120);
    expect(seedPrice('oak', 3)).toBe(40);
  });

  it('earns only while watered enough (48h window)', () => {
    expect(earningWindowHours()).toBe(48);
    const big = tree(30); // стадия 7 → 6/ч
    expect(incomeBetween(big, at(0), at(10))).toBe(60);
    expect(incomeBetween(big, at(40), at(60))).toBe(48); // только до 48ч
    expect(incomeBetween(big, at(50), at(60))).toBe(0);
    expect(incomePerHourNow(big, at(47))).toBe(6);
    expect(incomePerHourNow(big, at(49))).toBe(0);
  });

  it('seeds earn nothing, rate grows with stage', () => {
    expect(incomeBetween(tree(0), at(0), at(10))).toBe(0);
    expect(incomeBetween(tree(3), at(0), at(10))).toBe(10);
    expect(incomeBetween(tree(14), at(0), at(10))).toBe(30); // стадия 4 → 3/ч
    expect(incomeBetween(tree(22), at(0), at(10))).toBe(50); // стадия 6 → 5/ч
  });
});

describe('premium species', () => {
  it('earn more: rate × species multiplier, regular ones and unknown species ×1', () => {
    expect([incomeMultiplier('oak'), incomeMultiplier('maple'), incomeMultiplier('wisteria'), incomeMultiplier('moon')]).toEqual([1, 2, 2, 3]);
    expect(incomeMultiplier(undefined)).toBe(1);
    expect(incomeMultiplier('baobab')).toBe(1);
    const moon = { ...tree(30), species: 'moon' }; // последняя стадия: 6/ч × 3
    expect(incomePerHourNow(moon, at(1))).toBe(18);
    expect(incomeBetween(moon, at(0), at(10))).toBe(180);
    expect(incomePerHourNow(moon, at(49))).toBe(0); // хочет пить — не приносит, как и обычные
  });
  it('cost gems, not coins', () => {
    expect([premiumSeedPrice('maple'), premiumSeedPrice('wisteria'), premiumSeedPrice('moon')]).toEqual([30, 50, 90]);
  });
});

describe('daily gift', () => {
  it('first claim is day 1', () => {
    expect(dailyState(null, 0, at(5))).toEqual({ available: true, day: 1, streak: 1, reward: 10 });
  });
  it('continues the series on consecutive days and wraps after the last day', () => {
    expect(dailyState('2026-01-31', 1, at(5))).toMatchObject({ available: true, day: 2, streak: 2, reward: 15 });
    expect(dailyState('2026-01-31', 7, at(5))).toMatchObject({ day: 1, streak: 8, reward: 10 });
    expect(dailyState('2026-01-31', 6, at(5))).toMatchObject({ day: 7, reward: 60 });
  });
  it('is not available twice a day; a missed day restarts the series', () => {
    expect(dailyState('2026-02-01', 3, at(5))).toEqual({ available: false, day: 3, streak: 3, reward: 20 });
    expect(dailyState('2026-01-29', 5, at(5))).toMatchObject({ available: true, day: 1, streak: 1 });
  });
});

describe('daily quests', () => {
  const counters = { questDate: '2026-02-01', questWater: 1, questFertilize: 1, questClaimed: ['fertilize'] };
  it('tracks today progress and claimed state', () => {
    const q = Object.fromEntries(questsFor(counters, [{ thirsty: false }, { thirsty: true }], at(5)).map((x) => [x.id, x]));
    expect(q.water).toMatchObject({ title: 'Полей деревья 2 раза', progress: 1, target: 2, done: false, reward: 20 });
    expect(q.fertilize).toMatchObject({ progress: 1, done: true, claimed: true });
    expect(q.happy).toMatchObject({ progress: 1, target: 2, done: false });
  });
  it('resets on a new day; empty park is not "happy"', () => {
    const q = questsFor(counters, [], at(30));
    expect(q.every((x) => x.progress === 0 && !x.claimed && !x.done)).toBe(true);
  });
});
