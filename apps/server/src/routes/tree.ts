import type { FastifyInstance, FastifyRequest } from 'fastify';
import { CooldownError, type ApiError } from '@tree/shared';
import { validateInitData, type TelegramUser } from '../auth/initData';
import { env } from '../config';
import { getOrCreateTree, toDto, waterTree } from '../services/treeService';

declare module 'fastify' {
  interface FastifyRequest {
    tgUser: TelegramUser;
  }
}

function authenticate(req: FastifyRequest): TelegramUser | null {
  const header = req.headers.authorization ?? '';
  const [scheme, data] = header.split(' ');
  if (scheme === 'tma' && data) return validateInitData(data, env.botToken);
  if (env.devAuthBypass) return { id: 1, first_name: 'Dev' };
  return null;
}

export async function treeRoutes(app: FastifyInstance) {
  app.decorateRequest('tgUser', null as unknown as TelegramUser);
  app.addHook('preHandler', async (req, reply) => {
    if (!req.url.startsWith('/api/')) return;
    const user = authenticate(req);
    if (!user) return reply.code(401).send({ error: 'unauthorized' } satisfies ApiError);
    req.tgUser = user;
  });

  app.get('/api/tree', async (req) => {
    const tree = await getOrCreateTree(req.tgUser);
    return toDto({ ...tree, bestStreak: 0 }, new Date());
  });

  app.post('/api/tree/water', async (req, reply) => {
    const now = new Date();
    const tree = await getOrCreateTree(req.tgUser);
    try {
      return toDto({ ...(await waterTree(tree, now)), bestStreak: 0 }, now);
    } catch (e) {
      if (e instanceof CooldownError) {
        return reply.code(429).send({ error: 'cooldown', nextWaterAt: e.nextWaterAt.toISOString() } satisfies ApiError);
      }
      throw e;
    }
  });
}
