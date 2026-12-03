import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { treeRoutes } from './routes/tree';

/** Собирает Fastify-приложение. Если есть собранный фронт (apps/web/dist) — раздаёт его. */
export async function buildApp() {
  const app = Fastify({ logger: true });
  app.get('/health', async () => ({ ok: true }));
  await app.register(treeRoutes);

  const webDist = resolve(import.meta.dirname, '../../web/dist');
  if (existsSync(webDist)) {
    await app.register(fastifyStatic, { root: webDist });
  }
  return app;
}
