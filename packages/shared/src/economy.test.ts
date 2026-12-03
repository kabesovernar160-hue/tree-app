import { describe, expect, it } from 'vitest';
import { earningWindowHours, incomeBetween, incomePerHourNow, seedPrice } from './economy';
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
