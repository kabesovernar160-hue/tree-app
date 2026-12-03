import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, MAX_STAGE, STAGE_NAMES } from './config';
import {
  applyFertilizer,
  applyWatering,
  brokenStreak,
  computeTreeState,
  CooldownError,
  fertilizeAvailableAt,
  FertilizeCooldownError,
  stageFor,
  type TreeRecord,
} from './tree';

const H = 3_600_000;
const t0 = new Date('2026-01-10T12:00:00Z');
const fresh = (): TreeRecord => ({ growthPoints: 0, lastWateredAt: null, streak: 0, bestStreak: 0, lastStreakDate: null, createdAt: t0 });

describe('stageFor', () => {
  it('maps points to 8 stages', () => {
    expect([0, 1, 2, 3, 4, 7, 11, 16, 21, 22, 29, 30, 100].map((p) => stageFor(p))).toEqual([0, 0, 1, 1, 2, 3, 4, 5, 5, 6, 6, 7, 7]);
  });

  it('has a name and an income rate for every stage, max stage still at 30 points', () => {
    expect(DEFAULT_CONFIG.stageThresholds).toHaveLength(STAGE_NAMES.length);
    expect(DEFAULT_CONFIG.incomePerHour).toHaveLength(STAGE_NAMES.length);
    expect(DEFAULT_CONFIG.stageThresholds[MAX_STAGE]).toBe(30);
    expect(stageFor(30)).toBe(MAX_STAGE);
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

describe('streak shield', () => {
  const D = 24 * H;
  it('keeps a broken streak going when a shield is used', () => {
    let tree = applyWatering(fresh(), t0);
    tree = applyWatering(tree, new Date(t0.getTime() + D));
    expect(tree.streak).toBe(2);
    const late = new Date(t0.getTime() + 3 * D); // пропущен день
    expect(brokenStreak(tree, late)).toBe(2);
    expect(applyWatering(tree, late).streak).toBe(1);
    const saved = applyWatering(tree, late, DEFAULT_CONFIG, { shield: true });
    expect(saved.streak).toBe(3);
    expect(saved.bestStreak).toBe(3);
  });

  it('has nothing to save when the streak is alive or empty', () => {
    const tree = applyWatering(fresh(), t0);
    expect(brokenStreak(tree, new Date(t0.getTime() + D))).toBe(0);
    expect(brokenStreak(fresh(), t0)).toBe(0);
    // щит без сгоревшей серии ничего не меняет
    expect(applyWatering(tree, new Date(t0.getTime() + D), DEFAULT_CONFIG, { shield: true }).streak).toBe(2);
  });
});

describe('fertilizer', () => {
  it('adds growth and has its own daily cooldown, independent of watering', () => {
    const tree = applyWatering(fresh(), t0);
    const fed = applyFertilizer(tree, new Date(t0.getTime() + H));
    expect(fed.growthPoints).toBe(2);
    expect(fed.lastWateredAt).toEqual(tree.lastWateredAt);
    expect(() => applyFertilizer(fed, new Date(t0.getTime() + 20 * H))).toThrow(FertilizeCooldownError);
    expect(fertilizeAvailableAt(fed, new Date(t0.getTime() + 20 * H))?.getTime()).toBe(t0.getTime() + 25 * H);
    expect(applyFertilizer(fed, new Date(t0.getTime() + 25 * H)).growthPoints).toBe(3);
  });
});
