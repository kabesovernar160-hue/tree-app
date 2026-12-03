# 🌳 Tree App — Telegram Mini App

Парк-тамагочи в Telegram: сажай деревья (дуб, сакура, ель, яблоня, а скоро и редкие — огненный клён, глициния, лунное дерево) на участки, давай им имена и поливай. Каждое растёт через 8 стадий, и двух одинаковых деревьев не бывает; если забросить — вянет, и бот напомнит.
Стек: grammY · Fastify · Prisma + Postgres · React + Vite · TypeScript. Прод — Vercel + Neon. Подробности для разработчиков в [CLAUDE.md](CLAUDE.md), планы в [ROADMAP.md](ROADMAP.md).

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
| `DATABASE_URL` | Postgres. Локально `docker compose up -d db` → `postgresql://postgres:postgres@localhost:5432/tree` |
| `CRON_SECRET` | Только для Vercel: секрет крона напоминаний |
| `PORT` | Порт API, по умолчанию 3000 |
| `WATER_COOLDOWN_HOURS` | Как часто можно поливать, по умолчанию 8 |
| `REMINDER_AFTER_HOURS` | Через сколько часов без полива бот напоминает, по умолчанию 24 |
| `DEV_TOOLS` | `true` включает панель разработчика (Профиль → Настройки): выдать монеты, перемотать время, вырастить дерево. Только для беты |
| `NODE_ENV` / `DEV_AUTH_BYPASS` | `development` + `true` позволяет открыть Mini App в обычном браузере без Telegram (пользователь id=1). **Никогда не включайте в продакшене.** |

## Запуск локально
```bash
npm install
cp .env.example .env        # впишите BOT_TOKEN
docker compose up -d db     # локальный Postgres
npm run db:migrate          # применяет миграции
npm run dev:server          # API на :3000
npm run dev:web             # Mini App на :5173 (/api проксируется на :3000)
npm run dev:bot             # бот (long polling) + напоминания
```

Фронт без бэкенда: `VITE_MOCK=1 npm run dev:web` (мок-данные в памяти, кулдаун 30 с).
Галерея рисунков деревьев: http://localhost:5173/src/art/gallery.html
Каждый процесс запускается в отдельном терминале.

Проверки: `npm test` (Vitest, нужен запущенный Postgres, каждый тестовый файл получает свою схему) и `npm run typecheck`.

### Без Telegram
Поставьте `DEV_AUTH_BYPASS=true` и откройте http://localhost:5173: API примет запросы от тестового пользователя.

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

## Деплой
См. [DEPLOY.md](DEPLOY.md): Vercel + Neon Postgres, бот через webhook, напоминания через Vercel Cron.

## Как устроена игра
- В парке `maxSlots` участков (по умолчанию 6, `packages/shared/src/config.ts`). На каждый можно посадить дерево одного из 4 обычных видов (за монеты) или одного из 3 редких.
- Всё ниже — **для каждого дерева отдельно**.
- Каждый полив даёт +1 очко роста. Стадии: 0 → семечко, 2 → проросток, 4 → росток, 7 → саженец, 11 → молодое дерево, 16 → взрослое дерево, 22 → большое дерево, 30 → вековое дерево.
- Внешность дерева зависит от вида и от самого дерева: рост, ширина и густота кроны, наклон, оттенок листвы, цвет яблок выводятся из `id` дерева (`apps/web/src/art/traits.ts`).
- Вода 100% в течение 24 ч после полива, затем линейно падает до 0 к 72 ч. Ниже 50% дерево «хочет пить» и вянет.
- Streak — дни подряд (UTC) с хотя бы одним поливом; хранится и лучший streak.
- Монеты: первое дерево бесплатно, следующие семена платные (дуб 40, яблоня 60, ель 90, сакура 120). Деревья сами приносят монеты: от 1 до 6 в час со стадии «проросток» до «векового дерева» (`incomePerHour` в `config.ts`), пока напоены.
- Редкие виды (`PREMIUM_SPECIES_IDS` в `packages/shared/src/species.ts`): огненный клён, глициния, лунное дерево. Они красивее (свои рисунки, мерцание, листопад, грозди, свечение) и приносят больше: доход стадии × `speciesIncome` (×2, ×2, ×3). Цена в кристаллах 💎 (`premiumSeedPrices`). **Это заглушка:** кристаллов пока нет, сервер отвечает `403 premium_locked`. В бете с `DEV_TOOLS=true` редкие деревья сажаются бесплатно, чтобы проверить рисунки и доход. Мок ведёт себя так же; `?premium=locked` в адресе показывает вид «как в проде».
- Лавка (`packages/shared/src/shop.ts`, цены — `shopPrices` в `config.ts`): удобрение (+1 к росту, одному дереву раз в сутки), щит серии (тратится сам при поливе, если серия сгорела), 7 предметов декора для сада.
- Ежедневный подарок: 10→60 монет по дням серии из 7 дней; пропуск дня — серия с начала.
- Задания дня (обновляются в 00:00 UTC): полить 2 раза, удобрить, все деревья напоены — награды `questRewards`.
- Всё считается на сервере (`packages/shared/src/tree.ts`, `economy.ts`, `quests.ts`).

## API
Все запросы — с заголовком `Authorization: tma <Telegram.WebApp.initData>`. Типы — `packages/shared/src/api.ts`.

| Метод | Ответ |
|---|---|
| `GET /api/me` | профиль: монеты, инвентарь, декор, цены лавки, подарок дня, задания |
| `GET /api/park` | `{ maxSlots, trees[], serverTime }` |
| `POST /api/trees` `{species, name, slotIndex}` | новое дерево (400 `invalid`, 409 `slot_taken`) |
| `GET /api/trees/:id` | дерево (404 `not_found`) |
| `POST /api/trees/:id/water` | дерево + `stageUp`, `shieldUsed` (429 `cooldown` + `nextWaterAt`) |
| `POST /api/trees/:id/fertilize` | дерево + `stageUp` (400 `no_item`, 429 `cooldown` + `nextAt`) |
| `POST /api/shop/buy` `{item}` | `{ reward: 0, me }` (402 `not_enough_coins`, 409 `already_owned`) |
| `POST /api/daily` | `{ reward, me }` (409 `already_claimed`) |
| `POST /api/quests/:id/claim` | `{ reward, me }` (400 `not_done`, 409 `already_claimed`) |
| `POST /api/dev` | панель разработчика, только при `DEV_TOOLS=true` |
