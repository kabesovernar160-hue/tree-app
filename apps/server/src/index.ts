import { env } from './config';
import { buildApp } from './app';

if (!env.botToken && !env.devAuthBypass) {
  console.error('BOT_TOKEN is required');
  process.exit(1);
}

const app = await buildApp();
await app.listen({ port: env.port, host: '0.0.0.0' });
