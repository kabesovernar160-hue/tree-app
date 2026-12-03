import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import Fastify, { type FastifyError } from 'fastify';
import fastifyStatic from '@fastify/static';
import type { ApiError } from '@tree/shared';
import { registerAuth } from './auth/plugin';
import { HttpError } from './errors';
import { devRoutes } from './routes/dev';
import { meRoutes } from './routes/me';
import { treeRoutes } from './routes/tree';

/** Собирает Fastify-приложение. Если есть собранный фронт (apps/web/dist) — раздаёт его. */
export async function buildApp({ logger = true }: { logger?: boolean } = {}) {
  const app = Fastify({ logger });

  app.setErrorHandler((err: FastifyError, req, reply) => {
    if (err instanceof HttpError) {
      return reply.code(err.status).send({ error: err.code, message: err.message, ...err.extra } as ApiError);
    }
    if (err.statusCode && err.statusCode < 500) {
      return reply.code(err.statusCode).send({ error: 'invalid', message: err.message } satisfies ApiError);
    }
    req.log.error(err);
    return reply.code(500).send({ error: 'internal' } satisfies ApiError);
  });

  app.get('/health', async () => ({ ok: true }));
  registerAuth(app);
  await app.register(treeRoutes);
  await app.register(meRoutes);
  await app.register(devRoutes);

  const webDist = resolve(import.meta.dirname, '../../web/dist');
  if (existsSync(webDist)) {
    await app.register(fastifyStatic, { root: webDist });
  }
  return app;
}
