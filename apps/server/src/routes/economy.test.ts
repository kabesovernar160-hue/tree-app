import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { MAX_STAGE, type MeDto, type ParkDto, type TreeDto } from '@tree/shared';
import { initDataFor, setupTestEnv } from '../test/helpers';

let app: FastifyInstance;
// initData подписывается на каждый запрос — с учётом «перемотанных» часов (auth_date живёт 24 ч)
const auth = () => initDataFor({ id: 3001, first_name: 'Eco' });
const H = 3_600_000;

beforeAll(async () => {
  setupTestEnv();
  process.env.DEV_TOOLS = 'true';
  app = await (await import('../app')).buildApp({ logger: false });
});
afterEach(() => vi.useRealTimers());
afterAll(() => app?.close());

const call = (method: 'GET' | 'POST', url: string, payload?: object) =>
  app.inject({ method, url, payload, headers: { authorization: auth() } });
const me = async () => (await call('GET', '/api/me')).json<MeDto>();
const dev = (payload: object) => call('POST', '/api/dev', payload);

describe('seeds cost coins', () => {
  it('first tree is free, next costs the species price', async () => {
    let park = (await call('GET', '/api/park')).json<ParkDto>();
    expect(park.seedPrices).toEqual({ oak: 0, sakura: 0, spruce: 0, apple: 0 });
    expect((await call('POST', '/api/trees', { species: 'sakura', name: 'Айя', slotIndex: 0 })).statusCode).toBe(201);

    park = (await call('GET', '/api/park')).json<ParkDto>();
    expect(park.seedPrices).toEqual({ oak: 40, apple: 60, spruce: 90, sakura: 120 });
    const poor = await call('POST', '/api/trees', { species: 'oak', name: 'Дуб', slotIndex: 1 });
    expect(poor.statusCode).toBe(402);
    expect(poor.json().error).toBe('not_enough_coins');

    expect((await dev({ action: 'coins', amount: 100 })).statusCode).toBe(200);
    expect((await call('POST', '/api/trees', { species: 'oak', name: 'Дуб', slotIndex: 1 })).statusCode).toBe(201);
    expect((await me()).coins).toBe(60);
  });
});

describe('trees earn coins by themselves', () => {
  it('accrues income while watered, nothing while thirsty', async () => {
    const park = (await call('GET', '/api/park')).json<ParkDto>();
    const sakura = park.trees.find((t) => t.slotIndex === 0)!;
    // до векового дерева (последняя стадия → 6 монет/ч)
    for (let i = 0; i < MAX_STAGE; i++) await dev({ action: 'grow', treeId: sakura.id });
    const watered = (await call('POST', `/api/trees/${sakura.id}/water`)).json<TreeDto>();
    expect(watered.incomePerHour).toBe(6);

    const start = (await me()).coins;
    vi.useFakeTimers({ now: Date.now(), toFake: ['Date'] });
    vi.setSystemTime(Date.now() + 10 * H);
    const after10h = (await me()).coins;
    // сакура: 6/ч × 10 ч = 60; дуб (семечко) — 0
    expect(after10h - start).toBe(60);

    vi.setSystemTime(Date.now() + 100 * H); // далеко за окном 48 ч
    const late = (await me()).coins;
    expect(late - start).toBe(6 * 48);
    const tree = (await call('GET', `/api/trees/${sakura.id}`)).json<TreeDto>();
    expect(tree).toMatchObject({ thirsty: true, incomePerHour: 0 });
  });
});

describe('premium species in beta (DEV_TOOLS)', () => {
  it('can be planted for free and earns 3× more', async () => {
    const park = (await call('GET', '/api/park')).json<ParkDto>();
    expect(park.premiumAvailable).toBe(true);
    const slot = [0, 1, 2, 3, 4, 5].find((i) => !park.trees.some((t) => t.slotIndex === i))!;
    const before = (await me()).coins;
    const res = await call('POST', '/api/trees', { species: 'moon', name: 'Луна', slotIndex: slot });
    expect(res.statusCode).toBe(201);
    expect((await me()).coins).toBe(before); // бесплатно, монеты не тратятся
    const moon = res.json<TreeDto>();
    for (let i = 0; i < MAX_STAGE; i++) await dev({ action: 'grow', treeId: moon.id });
    const watered = (await call('POST', `/api/trees/${moon.id}/water`)).json<TreeDto>();
    expect(watered.incomePerHour).toBe(18); // 6/ч последней стадии × 3
  });
});

describe('dev panel', () => {
  it('skips time, resets cooldown, makes thirsty, resets park', async () => {
    const park = (await call('GET', '/api/park')).json<ParkDto>();
    const oak = park.trees.find((t) => t.slotIndex === 1)!;
    await call('POST', `/api/trees/${oak.id}/water`);
    expect((await call('GET', `/api/trees/${oak.id}`)).json<TreeDto>().canWater).toBe(false);

    await dev({ action: 'ready', treeId: oak.id });
    expect((await call('GET', `/api/trees/${oak.id}`)).json<TreeDto>()).toMatchObject({ canWater: true, water: 100 });

    await dev({ action: 'skip', hours: 60 });
    expect((await call('GET', `/api/trees/${oak.id}`)).json<TreeDto>().thirsty).toBe(true);

    await call('POST', `/api/trees/${oak.id}/water`);
    await dev({ action: 'thirsty', treeId: oak.id });
    expect((await call('GET', `/api/trees/${oak.id}`)).json<TreeDto>().water).toBeLessThan(50);

    expect((await dev({ action: 'grow', treeId: 999999 })).statusCode).toBe(404);
    expect((await dev({ action: 'coins', amount: 1.5 })).statusCode).toBe(400);

    await dev({ action: 'reset' });
    expect(await me()).toMatchObject({ coins: 0, treesPlanted: 0 });
  });
});

describe('concurrency (SQLite)', () => {
  it('handles many parallel park/me/water requests without lock timeouts', async () => {
    await dev({ action: 'coins', amount: 1000 });
    const tree = (await call('POST', '/api/trees', { species: 'oak', name: 'Параллель', slotIndex: 5 })).json<TreeDto>();
    await call('POST', `/api/trees/${tree.id}/water`);
    const reqs = Array.from({ length: 20 }, () => [
      call('GET', '/api/park'), call('GET', '/api/me'), call('POST', `/api/trees/${tree.id}/water`),
    ]).flat();
    const codes = (await Promise.all(reqs)).map((r) => r.statusCode);
    expect(codes.filter((c) => c >= 500)).toEqual([]);
  });
});
