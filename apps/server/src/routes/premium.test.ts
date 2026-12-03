import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { ParkDto } from '@tree/shared';
import { initDataFor, setupTestEnv } from '../test/helpers';

// Редкие виды без беты (DEV_TOOLS не задан): премиум-валюта — заглушка, сажать нельзя
let app: FastifyInstance;
const auth = initDataFor({ id: 5001, first_name: 'Prem' });

beforeAll(async () => {
  setupTestEnv();
  delete process.env.DEV_TOOLS;
  app = await (await import('../app')).buildApp({ logger: false });
});
afterAll(() => app?.close());

const call = (method: 'GET' | 'POST', url: string, payload?: object) =>
  app.inject({ method, url, payload, headers: { authorization: auth } });

describe('premium species (stub)', () => {
  it('park shows gem prices and that premium is not available yet', async () => {
    const park = (await call('GET', '/api/park')).json<ParkDto>();
    expect(park.premiumAvailable).toBe(false);
    expect(park.premiumSeedPrices).toEqual({ maple: 30, wisteria: 50, moon: 90 });
    expect(Object.keys(park.seedPrices)).toEqual(['oak', 'sakura', 'spruce', 'apple']);
  });

  it('refuses to plant a premium tree with premium_locked, regular ones still work', async () => {
    const res = await call('POST', '/api/trees', { species: 'moon', name: 'Луна', slotIndex: 0 });
    expect(res.statusCode).toBe(403);
    expect(res.json()).toMatchObject({ error: 'premium_locked' });
    expect((await call('GET', '/api/park')).json<ParkDto>().trees).toHaveLength(0);
    expect((await call('POST', '/api/trees', { species: 'oak', name: 'Дуб', slotIndex: 0 })).statusCode).toBe(201);
  });
});
