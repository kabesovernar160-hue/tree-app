import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { ApiError } from '@tree/shared';
import { env } from '../config';
import { validateInitData, type TelegramUser } from './initData';

declare module 'fastify' {
  interface FastifyRequest {
    tgUser: TelegramUser;
  }
}

function authenticate(req: FastifyRequest): TelegramUser | null {
  const [scheme, data] = (req.headers.authorization ?? '').split(' ');
  if (scheme === 'tma' && data) return validateInitData(data, env.botToken);
  if (env.devAuthBypass) return { id: 1, first_name: 'Dev' };
  return null;
}

/** Все маршруты /api/* требуют валидный Telegram initData */
export function registerAuth(app: FastifyInstance) {
  app.decorateRequest('tgUser', null as unknown as TelegramUser);
  app.addHook('preHandler', async (req, reply) => {
    if (!req.url.startsWith('/api/') || req.url.startsWith('/api/cron/')) return;
    const user = authenticate(req);
    if (!user) return reply.code(401).send({ error: 'unauthorized' } satisfies ApiError);
    req.tgUser = user;
  });
}
