import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { ParkDto, TreeDto, WaterResultDto } from '@tree/shared';
import { initDataFor, setupTestEnv } from '../test/helpers';

let app: FastifyInstance;
const alice = initDataFor({ id: 1001, first_name: 'Alice', photo_url: 'https://t.me/a.jpg' });
const bob = initDataFor({ id: 1002, first_name: 'Bob' });

beforeAll(async () => {
  setupTestEnv();
  const { buildApp } = await import('../app');
  app = await buildApp({ logger: false });
});
afterAll(async () => {
  vi.useRealTimers();
  await app?.close();
});

const call = (auth: string | null, method: 'GET' | 'POST', url: string, payload?: object) =>
  app.inject({ method, url, payload, headers: auth ? { authorization: auth } : {} });

describe('auth', () => {
  it('rejects requests without valid initData', async () => {
    expect((await call(null, 'GET', '/api/park')).statusCode).toBe(401);
    expect((await call('tma hash=00&user=%7B%7D', 'GET', '/api/park')).statusCode).toBe(401);
  });
});

describe('park', () => {
  let oakId: number;

  it('starts empty with maxSlots from config', async () => {
    const park = (await call(alice, 'GET', '/api/park')).json<ParkDto>();
    expect(park).toMatchObject({ maxSlots: 6, trees: [] });
  });

  it('plants a tree', async () => {
    const res = await call(alice, 'POST', '/api/trees', { species: 'oak', name: '  Дубок  ', slotIndex: 2 });
    expect(res.statusCode).toBe(201);
    const tree = res.json<TreeDto>();
    expect(tree).toMatchObject({ species: 'oak', name: 'Дубок', slotIndex: 2, stage: 0, water: 100, canWater: true });
    oakId = tree.id;
  });

  it('validates plant requests', async () => {
    const bad = [
      { species: 'palm', name: 'x', slotIndex: 0 },
      { species: 'oak', name: '', slotIndex: 0 },
      { species: 'oak', name: 'x'.repeat(17), slotIndex: 0 },
      { species: 'oak', name: 'x', slotIndex: 6 },
      { species: 'oak', name: 'x', slotIndex: 1.5 },
    ];
    for (const body of bad) expect((await call(alice, 'POST', '/api/trees', body)).statusCode).toBe(400);
    const taken = await call(alice, 'POST', '/api/trees', { species: 'sakura', name: 'Айя', slotIndex: 2 });
    expect(taken.statusCode).toBe(409);
    expect(taken.json().error).toBe('slot_taken');
  });

  it('waters with cooldown and reports stageUp', async () => {
    const first = (await call(alice, 'POST', `/api/trees/${oakId}/water`)).json<WaterResultDto>();
    expect(first).toMatchObject({ growthPoints: 1, streak: 1, bestStreak: 1, canWater: false, stageUp: false });
    const again = await call(alice, 'POST', `/api/trees/${oakId}/water`);
    expect(again.statusCode).toBe(429);
    expect(again.json()).toMatchObject({ error: 'cooldown', nextWaterAt: first.nextWaterAt });

    // перематываем время: второй полив → стадия 1 (порог 2)
    vi.useFakeTimers({ now: Date.now(), toFake: ['Date'] });
    let last: WaterResultDto = first;
    for (let i = 0; i < 1; i++) {
      vi.setSystemTime(Date.now() + 9 * 3_600_000);
      last = (await call(alice, 'POST', `/api/trees/${oakId}/water`)).json<WaterResultDto>();
    }
    vi.useRealTimers();
    expect(last).toMatchObject({ growthPoints: 2, stage: 1, stageName: 'Проросток', stageUp: true, stageStartAt: 2, nextStageAt: 4 });
  });

  it('isolates users from each other', async () => {
    expect((await call(bob, 'GET', `/api/trees/${oakId}`)).statusCode).toBe(404);
    expect((await call(bob, 'POST', `/api/trees/${oakId}/water`)).statusCode).toBe(404);
    expect((await call(bob, 'GET', '/api/park')).json<ParkDto>().trees).toEqual([]);
    // тот же слот у другого пользователя свободен
    expect((await call(bob, 'POST', '/api/trees', { species: 'apple', name: 'Ян', slotIndex: 2 })).statusCode).toBe(201);
  });

  it('returns 404 for unknown ids', async () => {
    expect((await call(alice, 'GET', '/api/trees/999999')).statusCode).toBe(404);
    expect((await call(alice, 'GET', '/api/trees/abc')).statusCode).toBe(404);
  });
});
