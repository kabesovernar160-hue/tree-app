/**
 * Сборка под Vercel (Build Output API v3) → .vercel/output
 *   static/            — собранный Mini App (apps/web/dist)
 *   functions/api.func — одна Node-функция (apps/bot/src/vercel.ts, бандл esbuild) + Prisma Client с движком для Vercel
 *   config.json        — маршруты (/api/*, /telegram/* → функция; остальное — SPA) и крон напоминаний
 * Деплой: npx vercel deploy --prod (сборка на Vercel: там же применяются миграции к Neon)
 *     или npx vercel deploy --prebuilt --prod (сборка локально, миграции — вручную, см. DEPLOY.md)
 */
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';

const root = resolve(import.meta.dirname, '..');
const out = join(root, '.vercel/output');
const fn = join(out, 'functions/api.func');
const run = (cmd) => execSync(cmd, { cwd: root, stdio: 'inherit' });

rmSync(out, { recursive: true, force: true });
mkdirSync(fn, { recursive: true });

// 0. Миграции БД — только при сборке на Vercel (там есть доступ к Neon и переменные проекта).
//    Прямой (не пулер) адрес: pgbouncer не поддерживает advisory lock, который берёт migrate.
if (process.env.VERCEL) {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL не задан: подключите Neon к проекту (Storage → Connect)');
  execSync('npx prisma migrate deploy --schema apps/server/prisma/schema.prisma', {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: url },
  });
}

// 1. Prisma Client (с движком rhel-openssl-3.0.x) и фронт
run('npx prisma generate --schema apps/server/prisma/schema.prisma');
run('npm run build -w @tree/web');
cpSync(join(root, 'apps/web/dist'), join(out, 'static'), { recursive: true });

// 2. Функция
await build({
  entryPoints: [join(root, 'apps/bot/src/vercel.ts')],
  outfile: join(fn, 'index.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  external: ['@prisma/client', '.prisma/client'],
  // CJS-зависимости внутри ESM-бандла
  banner: { js: "import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);" },
  logLevel: 'warning',
});
for (const dir of ['@prisma/client', '.prisma/client']) {
  cpSync(join(root, 'node_modules', dir), join(fn, 'node_modules', dir), { recursive: true, dereference: true });
}
// Движок нужен только под рантайм Vercel
const engines = join(fn, 'node_modules/.prisma/client');
for (const f of readdirSync(engines)) {
  if (f.startsWith('libquery_engine') && !f.includes('rhel-openssl-3.0.x')) rmSync(join(engines, f));
}
writeFileSync(join(fn, 'package.json'), JSON.stringify({ type: 'module' }));
writeFileSync(join(fn, '.vc-config.json'), JSON.stringify({
  runtime: 'nodejs22.x',
  handler: 'index.mjs',
  launcherType: 'Nodejs',
  shouldAddHelpers: false,
  maxDuration: 30,
  // рядом с базой Neon (eu-central-1), иначе каждый запрос к БД — через океан
  regions: ['fra1'],
}, null, 2));

// 3. Маршруты и крон
writeFileSync(join(out, 'config.json'), JSON.stringify({
  version: 3,
  routes: [
    { src: '^/(api|telegram|health)(/.*)?$', dest: '/api' },
    { handle: 'filesystem' },
    { src: '^/(.*)$', dest: '/index.html' },
  ],
  // Hobby-план Vercel: крон не чаще раза в сутки. 17:00 UTC = 20:00 МСК
  crons: [{ path: '/api/cron/reminders', schedule: '0 17 * * *' }],
}, null, 2));

if (!existsSync(join(fn, 'index.mjs'))) throw new Error('function bundle missing');
console.log('✓ .vercel/output ready');
