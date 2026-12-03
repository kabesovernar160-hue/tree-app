import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { utcDay, type MeDto, type RewardResultDto, type TreeDto, type WaterResultDto } from '@tree/shared';
import { initDataFor, setupTestEnv } from '../test/helpers';

let app: FastifyInstance;
const auth = () => initDataFor({ id: 4001, first_name: 'Shop' });
const H = 3_600_000;

beforeAll(async () => {
  setupTestEnv();
  process.env.DEV_TOOLS = 'true';
  app = await (await import('../app')).buildApp({ logger: false });
});
afterAll(() => app?.close());

const call = (method: 'GET' | 'POST', url: string, payload?: object) =>
  app.inject({ method, url, payload, headers: { authorization: auth() } });
const me = async () => (await call('GET', '/api/me')).json<MeDto>();
const db = async () => (await import('../db')).prisma;
const userId = async () => (await (await db()).user.findUniqueOrThrow({ where: { telegramId: 4001n } })).id;
const setCoins = async (coins: number) => (await db()).user.update({ where: { id: await userId() }, data: { coins } });

describe('profile', () => {
  it('has empty inventory, a daily gift and three quests', async () => {
    const m = await me();
    expect(m.inventory).toEqual({ fertilizer: 0, shield: 0 });
    expect(m.decor).toEqual([]);
    expect(m.shopPrices.fertilizer).toBe(30);
    expect(m.daily).toMatchObject({ available: true, day: 1, reward: 10, rewards: [10, 15, 20, 25, 30, 40, 60] });
    expect(m.quests.map((q) => q.id)).toEqual(['water', 'fertilize', 'happy']);
  });
});

describe('shop', () => {
  it('rejects unknown items', async () => {
    expect((await call('POST', '/api/shop/buy', { item: 'rocket' })).statusCode).toBe(400);
  });

  it('buys consumables and decor, decor only once', async () => {
    await setCoins(200);
    let r = await call('POST', '/api/shop/buy', { item: 'fertilizer' });
    expect(r.statusCode).toBe(200);
    expect(r.json<RewardResultDto>().me).toMatchObject({ coins: 170, inventory: { fertilizer: 1, shield: 0 } });

    r = await call('POST', '/api/shop/buy', { item: 'bench' });
    expect(r.json<RewardResultDto>().me).toMatchObject({ coins: 90, decor: ['bench'] });

    r = await call('POST', '/api/shop/buy', { item: 'bench' });
    expect(r.statusCode).toBe(409);
    expect(r.json().error).toBe('already_owned');

    r = await call('POST', '/api/shop/buy', { item: 'pond' });
    expect(r.statusCode).toBe(402);
    expect(r.json().error).toBe('not_enough_coins');
    expect((await me()).coins).toBe(90);
    const txs = await (await db()).coinTransaction.findMany({ where: { userId: await userId(), reason: 'shop_purchase' } });
    expect(txs.map((t) => t.amount)).toEqual([-30, -80]);
  });

  it('parallel purchases never overspend', async () => {
    await setCoins(100); // хватает на 3 удобрения
    const before = (await me()).inventory.fertilizer;
    const res = await Promise.all(Array.from({ length: 6 }, () => call('POST', '/api/shop/buy', { item: 'fertilizer' })));
    expect(res.filter((r) => r.statusCode === 200)).toHaveLength(3);
    const m = await me();
    expect(m.coins).toBe(10);
    expect(m.inventory.fertilizer).toBe(before + 3);
  });
});

describe('daily gift', () => {
  it('can be claimed once a day, also under parallel requests', async () => {
    await setCoins(0);
    const res = await Promise.all(Array.from({ length: 4 }, () => call('POST', '/api/daily')));
    const ok = res.filter((r) => r.statusCode === 200);
    expect(ok).toHaveLength(1);
    expect(ok[0].json<RewardResultDto>()).toMatchObject({ reward: 10, me: { coins: 10, daily: { available: false, day: 1 } } });
    expect(res.filter((r) => r.statusCode === 409).every((r) => r.json().error === 'already_claimed')).toBe(true);
  });

  it('continues the series next day', async () => {
    const yesterday = utcDay(new Date(Date.now() - 24 * H));
    await (await db()).user.update({ where: { id: await userId() }, data: { lastDailyDate: yesterday, dailyStreak: 1 } });
    const r = (await call('POST', '/api/daily')).json<RewardResultDto>();
    expect(r.reward).toBe(15);
    expect(r.me.daily).toMatchObject({ day: 2, streak: 2 });
  });
});

describe('fertilizer, quests and shield', () => {
  let tree: TreeDto;

  it('fertilizer needs an item, grows the tree and has a cooldown', async () => {
    const prisma = await db();
    await prisma.user.update({ where: { id: await userId() }, data: { fertilizer: 0 } });
    tree = (await call('POST', '/api/trees', { species: 'oak', name: 'Дуб', slotIndex: 0 })).json<TreeDto>();
    expect(tree).toMatchObject({ canFertilize: true, nextFertilizeAt: null, brokenStreak: 0 });

    let r = await call('POST', `/api/trees/${tree.id}/fertilize`);
    expect(r.statusCode).toBe(400);
    expect(r.json().error).toBe('no_item');

    await prisma.user.update({ where: { id: await userId() }, data: { fertilizer: 2 } });
    await prisma.tree.update({ where: { id: tree.id }, data: { growthPoints: 1 } }); // до стадии 1 — одно очко
    r = await call('POST', `/api/trees/${tree.id}/fertilize`);
    expect(r.statusCode).toBe(200);
    expect(r.json<WaterResultDto>()).toMatchObject({ growthPoints: 2, stage: 1, stageUp: true, canFertilize: false });

    r = await call('POST', `/api/trees/${tree.id}/fertilize`);
    expect(r.statusCode).toBe(429);
    expect(r.json().nextAt).toBeTruthy();
    expect((await me()).inventory.fertilizer).toBe(1); // второе не потрачено
  });

  it('quests: progress from actions, reward once, not before done', async () => {
    let q = (await me()).quests;
    expect(q.find((x) => x.id === 'fertilize')).toMatchObject({ progress: 1, done: true, claimed: false });
    expect(q.find((x) => x.id === 'water')).toMatchObject({ progress: 0, done: false });

    expect((await call('POST', '/api/quests/water/claim')).json().error).toBe('not_done');
    expect((await call('POST', '/api/quests/nope/claim')).statusCode).toBe(404);

    const coins = (await me()).coins;
    const r = await call('POST', '/api/quests/fertilize/claim');
    expect(r.statusCode).toBe(200);
    expect(r.json<RewardResultDto>()).toMatchObject({ reward: 15, me: { coins: coins + 15 } });
    expect((await call('POST', '/api/quests/fertilize/claim')).json().error).toBe('already_claimed');

    await call('POST', `/api/trees/${tree.id}/water`);
    q = (await me()).quests;
    expect(q.find((x) => x.id === 'water')).toMatchObject({ progress: 1 });
    expect(q.find((x) => x.id === 'happy')).toMatchObject({ progress: 1, target: 1, done: true });
  });

  it('quest counters from another day are reset', async () => {
    const prisma = await db();
    await prisma.user.update({ where: { id: await userId() }, data: { questDate: '2000-01-01', questWater: 9, questClaimed: ['water'] } });
    const q = (await me()).quests.find((x) => x.id === 'water')!;
    expect(q).toMatchObject({ progress: 0, claimed: false });
  });

  it('shield saves a broken streak on watering', async () => {
    const prisma = await db();
    const long = new Date(Date.now() - 72 * H);
    await prisma.tree.update({ where: { id: tree.id }, data: { lastWateredAt: long, lastStreakDate: utcDay(long), streak: 5, bestStreak: 5 } });
    await prisma.user.update({ where: { id: await userId() }, data: { shield: 1 } });
    const t = (await call('GET', `/api/trees/${tree.id}`)).json<TreeDto>();
    expect(t).toMatchObject({ streak: 0, brokenStreak: 5 });

    const r = (await call('POST', `/api/trees/${tree.id}/water`)).json<WaterResultDto>();
    expect(r).toMatchObject({ shieldUsed: true, streak: 6, bestStreak: 6, brokenStreak: 0 });
    expect((await me()).inventory.shield).toBe(0);
  });

  it('without a shield the streak restarts', async () => {
    const prisma = await db();
    const long = new Date(Date.now() - 72 * H);
    await prisma.tree.update({ where: { id: tree.id }, data: { lastWateredAt: long, lastStreakDate: utcDay(long), streak: 4 } });
    const r = (await call('POST', `/api/trees/${tree.id}/water`)).json<WaterResultDto>();
    expect(r).toMatchObject({ shieldUsed: false, streak: 1 });
  });
});

describe('dev: items and new day', () => {
  it('grants items and resets the day', async () => {
    const inv = (await me()).inventory;
    await call('POST', '/api/dev', { action: 'items' });
    expect((await me()).inventory).toEqual({ fertilizer: inv.fertilizer + 5, shield: inv.shield + 2 });
    await call('POST', '/api/dev', { action: 'newday' });
    const m = await me();
    expect(m.daily.available).toBe(true);
    expect(m.quests.every((q) => !q.claimed)).toBe(true);
  });
});
