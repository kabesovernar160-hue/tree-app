import { describe, expect, it } from 'vitest';
import { applyWatering, computeTreeState, CooldownError, stageFor, type TreeRecord } from './tree';

const H = 3_600_000;
const t0 = new Date('2026-01-10T12:00:00Z');
const fresh = (): TreeRecord => ({ growthPoints: 0, lastWateredAt: null, streak: 0, bestStreak: 0, lastStreakDate: null, createdAt: t0 });

describe('stageFor', () => {
  it('maps points to 5 stages', () => {
    expect([0, 2, 3, 7, 14, 29, 30, 100].map((p) => stageFor(p))).toEqual([0, 0, 1, 2, 3, 3, 4, 4]);
  });
});

describe('health', () => {
  it('is 100 within 24h, decays to 0 at 72h', () => {
    const tree = applyWatering(fresh(), t0);
    expect(computeTreeState(tree, new Date(t0.getTime() + 24 * H)).health).toBe(100);
    expect(computeTreeState(tree, new Date(t0.getTime() + 48 * H)).health).toBe(50);
    const s = computeTreeState(tree, new Date(t0.getTime() + 60 * H));
    expect(s.health).toBe(25);
    expect(s.wilting).toBe(true);
    expect(computeTreeState(tree, new Date(t0.getTime() + 100 * H)).health).toBe(0);
  });
});

describe('watering', () => {
  it('enforces cooldown', () => {
    const tree = applyWatering(fresh(), t0);
    expect(() => applyWatering(tree, new Date(t0.getTime() + 7 * H))).toThrow(CooldownError);
    const s = computeTreeState(tree, new Date(t0.getTime() + 1 * H));
    expect(s.canWater).toBe(false);
    expect(s.nextWaterAt?.getTime()).toBe(t0.getTime() + 8 * H);
    expect(applyWatering(tree, new Date(t0.getTime() + 8 * H)).growthPoints).toBe(2);
  });

  it('counts streak per UTC day and resets after a gap', () => {
    let tree = applyWatering(fresh(), t0);
    expect(tree.streak).toBe(1);
    tree = applyWatering(tree, new Date(t0.getTime() + 9 * H));
    expect(tree.streak).toBe(1);
    tree = applyWatering(tree, new Date(t0.getTime() + 24 * H));
    expect(tree.streak).toBe(2);
    expect(computeTreeState(tree, new Date(t0.getTime() + 72 * H)).streak).toBe(0);
    tree = applyWatering(tree, new Date(t0.getTime() + 72 * H));
    expect(tree.streak).toBe(1);
    expect(tree.bestStreak).toBe(2);
  });
});
