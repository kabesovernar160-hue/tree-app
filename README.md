# 🌳 Tree App — Telegram Mini App

Дерево-тамагочи в Telegram: поливай дерево, и оно растёт (5 стадий). Если забросить, вянет.
Стек: grammY · Fastify · Prisma + SQLite · React + Vite · TypeScript. Подробности для разработчиков в [CLAUDE.md](CLAUDE.md), планы в [ROADMAP.md](ROADMAP.md).

## Структура
```
apps/bot      — Telegram-бот (/start, напоминания)
apps/server   — API (Fastify), Prisma-схема и миграции
apps/web      — Mini App (React + Vite)
packages/shared — общие типы, конфиг игры, логика роста (с тестами)
```

## Требования
- Node.js 20+ (проверено на 22)
- Бот, созданный через [@BotFather](https://t.me/BotFather)
- Туннель с HTTPS: [ngrok](https://ngrok.com/) или `cloudflared`. Telegram открывает Mini App только по https.

## Переменные окружения
Скопируйте `.env.example` в `.env` в корне репозитория:

| Переменная | Описание |
|---|---|
| `BOT_TOKEN` | Токен от BotFather. Нужен боту и серверу для проверки initData |
| `WEBAPP_URL` | Публичный https-URL Mini App (адрес туннеля) |
| `DATABASE_URL` | SQLite, по умолчанию `file:./dev.db` (файл в `apps/server/prisma/`) |
| `PORT` | Порт API, по умолчанию 3000 |
| `WATER_COOLDOWN_HOURS` | Как часто можно поливать, по умолчанию 8 |
| `REMINDER_AFTER_HOURS` | Через сколько часов без полива бот напоминает, по умолчанию 24 |
| `NODE_ENV` / `DEV_AUTH_BYPASS` | `development` + `true` позволяет открыть Mini App в обычном браузере без Telegram (пользователь id=1). **Никогда не включайте в продакшене.** |

## Запуск локально
```bash
npm install
cp .env.example .env        # впишите BOT_TOKEN
npm run db:migrate          # создаёт SQLite и применяет миграции
npm run dev:server          # API на :3000
npm run dev:web             # Mini App на :5173 (/api проксируется на :3000)
npm run dev:bot             # бот (long polling) + напоминания
```
Каждый процесс запускается в отдельном терминале.

Проверки: `npm test` (Vitest) и `npm run typecheck`.

### Без Telegram
Поставьте `DEV_AUTH_BYPASS=true` и откройте http://localhost:5173: API примет запросы от тестового пользователя.

Проверить настоящую авторизацию (с `DEV_AUTH_BYPASS=false`) тоже можно без Telegram:
```bash
npm run dev:initdata -- 42   # initData для пользователя id=42, подписанный BOT_TOKEN из .env
```
Скрипт печатает заголовок `Authorization` для curl и ссылку для браузера: `@twa-dev/sdk` читает initData из `#tgWebAppData=...` в URL.
SDK запоминает initData в `sessionStorage`, поэтому в той же вкладке авторизация сохранится и после перезагрузки без хеша. Чтобы проверить экран «Откройте приложение через Telegram-бота», откройте новую вкладку.

## Тестирование Mini App в Telegram через туннель
Vite проксирует `/api` на бэкенд, поэтому достаточно **одного** туннеля на порт 5173.

1. Поднимите туннель:
   ```bash
   ngrok http 5173
   # или: cloudflared tunnel --url http://localhost:5173
   ```
2. Скопируйте https-адрес (например, `https://abcd-1-2-3-4.ngrok-free.app`) в `WEBAPP_URL` в `.env`.
3. Перезапустите бота (`npm run dev:bot`), чтобы он подхватил новый URL.
4. Необязательно: в @BotFather → `/mybots` → Bot Settings → Menu Button укажите тот же URL, тогда Mini App будет открываться и из кнопки меню.
5. Напишите боту `/start` и нажмите «🌳 Открыть дерево».

На бесплатном ngrok адрес меняется при каждом запуске, и шаги 2–3 придётся повторять.
Если ngrok показывает страницу-предупреждение, нажмите «Visit Site» один раз или используйте cloudflared.

Чтобы проверить напоминание быстро, поставьте `REMINDER_AFTER_HOURS=0.01` и перезапустите бота. Проверка идёт раз в 15 минут и один раз сразу при старте.
Пока дерево не полито, напоминание повторяется не чаще раза в `REMINDER_AFTER_HOURS`. С `0.01` оно будет приходить при каждой проверке (раз в 15 минут), так что после проверки верните 24. Полив сбрасывает счётчик.

## Деплой
См. [DEPLOY.md](DEPLOY.md): Render, один Docker-сервис, бот через webhook.

## Как устроена игра
- Каждый полив даёт +1 очко роста. Стадии: 0 → семечко, 3 → росток, 7 → саженец, 14 → молодое дерево, 30 → большое дерево.
- Здоровье держится на 100% в течение 24 ч после полива, затем линейно падает до 0 к 72 ч. Ниже 50% дерево вянет.
- Streak — сколько дней подряд (по UTC) был хотя бы один полив.
- Всё считается на сервере (`packages/shared/src/tree.ts`). Клиент получает готовое состояние и время следующего полива.

## API
Все запросы отправляются с заголовком `Authorization: tma <Telegram.WebApp.initData>`.
- `GET /api/tree` — состояние дерева. Пользователь и дерево создаются при первом запросе.
- `POST /api/tree/water` — полить. Если ещё рано, отвечает `429 { error: "cooldown", nextWaterAt }`.
