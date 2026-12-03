import type { FastifyInstance } from 'fastify';
import type { MeDto } from '@tree/shared';
import { env } from '../config';
import { prisma } from '../db';
import { settleIncome } from '../economy';
import { upsertUser } from '../services/userService';

export async function meRoutes(app: FastifyInstance) {
  app.get('/api/me', async (req): Promise<MeDto> => {
    let user = await upsertUser(req.tgUser);
    if (await settleIncome(user.id)) user = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    const agg = await prisma.tree.aggregate({ where: { userId: user.id }, _count: true, _max: { bestStreak: true } });
    return {
      firstName: user.firstName ?? 'Садовник',
      photoUrl: user.photoUrl,
      coins: user.coins,
      treesPlanted: agg._count,
      bestStreak: agg._max.bestStreak ?? 0,
      devTools: env.devTools,
    };
  });
}
