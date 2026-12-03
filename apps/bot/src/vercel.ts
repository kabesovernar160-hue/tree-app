/**
 * Vercel Function: один обработчик на всё серверное — API (/api/*), webhook бота (/telegram/<secret>)
 * и крон напоминаний (/api/cron/reminders). Статика Mini App раздаётся Vercel напрямую.
 * Сборка: scripts/build-vercel.mjs (Build Output API). Инстанс приложения переиспользуется между вызовами.
 */
import { createHash } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { FastifyInstance } from 'fastify';
import { webhookCallback } from 'grammy';
import { buildApp } from '@tree/server/app';
import { env } from '@tree/server/config';
import { createBot } from './bot';
import { sendReminders } from './reminders';

export function publicUrl(): string {
  const explicit = process.env.WEBAPP_URL;
  if (explicit) return explicit.replace(/\/$/, '');
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  return host ? `https://${host}` : '';
}

/** Секрет пути и заголовка webhook — производный от токена, чтобы не заводить ещё переменную */
export function webhookSecret(token: string): string {
  return createHash('sha256').update(token).digest('hex').slice(0, 32);
}

async function create(): Promise<FastifyInstance> {
  const app = await buildApp();
  if (env.botToken) {
    const { bot, keyboard } = createBot(env.botToken, publicUrl());
    const secret = webhookSecret(env.botToken);
    app.post(`/telegram/${secret}`, webhookCallback(bot, 'fastify', { secretToken: secret }));

    // Vercel Cron шлёт GET с Authorization: Bearer $CRON_SECRET
    app.get('/api/cron/reminders', async (req, reply) => {
      const cronSecret = process.env.CRON_SECRET;
      if (!cronSecret || req.headers.authorization !== `Bearer ${cronSecret}`) {
        return reply.code(401).send({ error: 'unauthorized' });
      }
      const sent = await sendReminders(bot, keyboard);
      return { ok: true, sent };
    });
  }
  await app.ready();
  return app;
}

let appPromise: Promise<FastifyInstance> | null = null;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  appPromise ??= create().catch((e) => {
    appPromise = null;
    throw e;
  });
  const app = await appPromise;
  app.server.emit('request', req, res);
}
