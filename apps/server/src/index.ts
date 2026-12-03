import Fastify from 'fastify';
import { env } from './config';
import { treeRoutes } from './routes/tree';

if (!env.botToken && !env.devAuthBypass) {
  console.error('BOT_TOKEN is required');
  process.exit(1);
}

// BigInt (telegramId) в JSON не сериализуется — наружу его не отдаём.
const app = Fastify({ logger: true });
app.get('/health', async () => ({ ok: true }));
await app.register(treeRoutes);
await app.listen({ port: env.port, host: '0.0.0.0' });
