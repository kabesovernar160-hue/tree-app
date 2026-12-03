# Деплой на Vercel

Прод: **Vercel** (Mini App + серверная функция) и **Neon Postgres** (база, подключается из панели Vercel).

## Как устроено
- `npm run build:vercel` (`scripts/build-vercel.mjs`) собирает `.vercel/output` по Build Output API:
  - `static/` — Mini App;
  - `functions/api.func` — одна Node-функция (`apps/bot/src/vercel.ts`): API `/api/*`, webhook бота `/telegram/<secret>`, крон `/api/cron/reminders`;
  - `config.json` — маршруты и крон напоминаний (раз в сутки, 17:00 UTC = 20:00 МСК: ограничение бесплатного плана).
- Бот работает через webhook, polling на Vercel невозможен.

## Переменные окружения проекта на Vercel
| Переменная | Откуда |
|---|---|
| `DATABASE_URL` | создаётся интеграцией Neon (Storage → Neon), пулер-адрес |
| `DATABASE_URL_UNPOOLED` | тоже от Neon: прямой адрес, нужен для миграций |
| `BOT_TOKEN` | @BotFather |
| `CRON_SECRET` | случайная строка: Vercel подставляет её в запрос крона |
| `DEV_TOOLS` | `true` только на время беты |
| `WEBAPP_URL` | необязательно (по умолчанию адрес проекта) |

## Деплой
```bash
npm install
npx vercel link                                  # один раз
npx vercel env pull .env.vercel                  # переменные проекта
DATABASE_URL=$(grep ^DATABASE_URL_UNPOOLED= .env.vercel | cut -d= -f2- | tr -d '"') \
  npx prisma migrate deploy --schema apps/server/prisma/schema.prisma   # миграции
npm run build:vercel
npx vercel deploy --prebuilt --prod
```
После первого деплоя (или смены домена) переустановите webhook бота:
`https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=https://<домен>/telegram/<secret>&secret_token=<secret>`,
где `<secret>` — первые 32 символа sha256(BOT_TOKEN) в hex (`apps/bot/src/vercel.ts → webhookSecret`).

## Свой сервер (не Vercel)
`apps/bot/src/prod.ts` — обычный Node-процесс (API + статика + webhook + напоминания каждые 15 мин). Нужен Postgres в `DATABASE_URL`.
