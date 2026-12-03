import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { MeDto } from '@tree/shared';
import { initDataFor, setupTestEnv } from '../test/helpers';

let app: FastifyInstance;
const auth = initDataFor({ id: 2001, first_name: 'Карина', photo_url: 'https://t.me/i/k.jpg' });

beforeAll(async () => {
  setupTestEnv();
  app = await (await import('../app')).buildApp({ logger: false });
});
afterAll(() => app?.close());

const me = async () => (await app.inject({ url: '/api/me', headers: { authorization: auth } })).json<MeDto>();

describe('/api/me and economy', () => {
  it('returns profile from Telegram data', async () => {
    expect(await me()).toMatchObject({
      firstName: 'Карина', photoUrl: 'https://t.me/i/k.jpg', coins: 0, treesPlanted: 0, bestStreak: 0, devTools: false,
    });
  });

  it('counts trees and best streak', async () => {
    const { prisma } = await import('../db');
    await prisma.user.update({ where: { telegramId: 2001n }, data: { coins: 1000 } }); // второе семечко платное
    for (const [slotIndex, species] of [[0, 'oak'], [1, 'spruce']] as const) {
      await app.inject({ method: 'POST', url: '/api/trees', headers: { authorization: auth }, payload: { species, name: 'T', slotIndex } });
    }
    await prisma.tree.updateMany({ where: { slotIndex: 1 }, data: { bestStreak: 5 } });
    expect(await me()).toMatchObject({ treesPlanted: 2, bestStreak: 5 });
  });

  it('credits coins atomically with history', async () => {
    const { prisma } = await import('../db');
    const { creditCoins } = await import('../economy');
    const user = await prisma.user.findUniqueOrThrow({ where: { telegramId: 2001n } });
    await prisma.user.update({ where: { id: user.id }, data: { coins: 0 } });
    expect(await creditCoins(user.id, 50, 'dev_grant')).toBe(50);
    expect(await creditCoins(user.id, -20, 'dev_grant')).toBe(30);
    expect((await me()).coins).toBe(30);
    expect(await prisma.coinTransaction.count({ where: { userId: user.id, reason: 'dev_grant' } })).toBe(2);
  });
});
