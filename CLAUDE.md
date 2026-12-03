# Tree App — Telegram Mini App «дерево-тамагочи»

Пользователь открывает Mini App через бота. У него парк: несколько деревьев разных видов на участках, за каждым ухаживает отдельно (полив, рост, увядание, streak — на дерево).
Текущий этап и будущие — см. ROADMAP.md. **Не добавлять фичи будущих этапов без согласования.**

## Стек
- Монорепо на npm workspaces, TypeScript везде (strict).
- `packages/shared` — общие типы API, конфиг игры, чистая логика дерева (`computeTreeState`, `applyWatering`). Тесты: Vitest.
- `apps/server` — Fastify + Prisma + Postgres (Neon в проде). Проверка Telegram initData, API дерева.
- `apps/bot` — grammY: /start с кнопкой web_app, напоминания (интервальный цикл). Пишет в ту же БД через Prisma-клиент сервера.
- `apps/web` — React + Vite, `@twa-dev/sdk`, Framer Motion, шрифт Nunito (`@fontsource`). Вся графика — SVG-код, без картинок.
  - `src/api/` — клиент API + мок; `src/art/` — рисунки деревьев (`TreeArt`, генераторы видов в `species.tsx`, индивидуальность в `traits.ts`), галерея `src/art/gallery.html`.
- Монеты: формулы (цены семян, доход деревьев, ежедневный подарок) — ТОЛЬКО в `packages/shared/src/economy.ts` + константы в `config.ts`; каталог лавки и задания — `shop.ts`, `quests.ts`; операции с балансом (`creditCoins`, `settleIncome`) — `apps/server/src/economy/`. Доход начисляется «лениво»: при чтении парка/профиля и перед поливом.
- Панель разработчика (бета): `POST /api/dev` (`apps/server/src/routes/dev.ts`), включается env `DEV_TOOLS=true`. **В проде с реальными игроками — выключить.**

## Команды
```bash
npm install
cp .env.example .env          # заполнить BOT_TOKEN, WEBAPP_URL
docker compose up -d db       # локальный Postgres (нужен и для тестов)
npm run db:migrate            # prisma migrate dev
npm run dev:server            # API :3000
npm run dev:web               # Vite :5173 (проксирует /api на :3000)
npm run dev:bot               # бот (long polling) + напоминания
npm test                      # vitest (юнит + интеграционные тесты API; каждый файл — своя схема Postgres)
npm run build:vercel          # сборка под Vercel → .vercel/output
npm run typecheck
VITE_MOCK=1 npm run dev:web   # фронт без бэкенда, на моке (apps/web/src/api/mock.ts)
```

## Правила кода
- **Клиенту не доверяем.** Telegram ID берётся только из initData, проверенного HMAC на сервере (`apps/server/src/auth/initData.ts`). Время — только серверное.
- Рост/здоровье/streak считаются в `packages/shared/src/tree.ts` чистыми функциями от `(state, now)`; здоровье в БД не хранится. Любое изменение правил — с тестом в `tree.test.ts`.
- Игровые константы — только в `packages/shared/src/config.ts` (часть переопределяется через env). Никаких магических чисел в компонентах.
- Фронт ходит в API только через `apps/web/src/api/` (заголовок `Authorization: tma <initData>`), а экраны берут данные из `store.tsx`.
- Типы запросов/ответов — в `packages/shared/src/api.ts`, общие для сервера и клиента.
- Изменения схемы БД — только через `prisma migrate dev --name <описание>`, миграции коммитим. Если миграция требует переноса данных — `--create-only`, правим SQL, проверяем на копии БД.
- Новый эндпоинт — с интеграционным тестом (`apps/server/src/routes/*.test.ts`, хелперы в `src/test/helpers.ts`).
- Секреты только в `.env` (в git не попадает). Новую переменную — сразу в `.env.example` и README.

## Git
- Каждая фича — отдельная ветка (`feat/...`, `fix/...`, `docs/...`, `chore/...`), небольшие коммиты с понятными сообщениями (Conventional Commits: `feat(server): ...`).
- Перед мерджем: `npm test && npm run typecheck`.
- Работают два человека — не переписывайте чужую историю (без force-push в общие ветки).

## Продакшен
- **Vercel + Neon Postgres**, подробности и команды — DEPLOY.md.
- Серверная часть — одна функция `apps/bot/src/vercel.ts` (API + webhook бота + крон напоминаний), сборка `scripts/build-vercel.mjs` (Build Output API, esbuild-бандл + Prisma engine `rhel-openssl-3.0.x`).
- Функции живут недолго: никаких setInterval/фоновых задач в коде, который работает на Vercel. Периодика — только через крон в `build-vercel.mjs` (Hobby: раз в сутки).
- Prisma-клиент один на инстанс (`globalThis`), через пулер Neon — `pgbouncer=true`, `connection_limit=1` (см. `apps/server/src/db.ts`).
- Локально бот работает на polling (`apps/bot/src/index.ts`) и при старте снимает webhook. Не запускайте локальный бот с прод-токеном, иначе прод перестанет получать апдейты.
- `apps/bot/src/prod.ts` — вариант для своего сервера (долгоживущий процесс).

## Этап 2: разделение работы
План: `docs/STAGE2_PLAN.md`. Интеграционная ветка: `stage-2`, фичи — `feat/s2-*` → PR в `stage-2`.
- **Часть A** (бэкенд/бот/монеты/рисунки): `packages/shared`, `apps/server`, `apps/bot`, `apps/web/src/art/`, `apps/web/src/api/`.
- **Часть B** (оболочка/экраны/дизайн): остальное в `apps/web/` — см. `HANDOFF-2.md`.
- Контракт: `packages/shared/src/api.ts` (DTO), `species.ts`, props `TreeArt`. Меняется только по договорённости обеих сторон.
- Виды: обычные (`REGULAR_SPECIES_IDS`, за монеты) и редкие (`PREMIUM_SPECIES_IDS`: клён, глициния, лунное). Редкие приносят больше (`speciesIncome` в `config.ts`, множитель применяется в `economy.ts`) и стоят кристаллы (`premiumSeedPrices`). Премиум-валюта — заглушка (`premium.ts`): сажать редкие можно только при `DEV_TOOLS=true` и бесплатно, иначе `403 premium_locked`. Новый вид = id в `species.ts` + цена/множитель в `config.ts` + палитра в `art/palette.ts` + семечко и генератор в `art/species.tsx`.
- Стадий 8 (`STAGE_NAMES`, `MAX_STAGE` в `config.ts`). Не хардкодить число стадий в компонентах: брать `MAX_STAGE`, высоту кроны — `treeTopFraction()`.
- Везде, где рисуется конкретное дерево, передавать `<TreeArt seed={tree.id}>`, иначе оно потеряет свою внешность. Без `seed` рисуется эталон вида (превью в шторке).
- Мок (`apps/web/src/api/mock.ts`) обязан вести себя как сервер: при изменении API обновлять оба.

## Фронтенд (apps/web/src)
- `main.tsx` → `initTelegram()` (тема, safe area, expand, haptics) → `StoreProvider` → `App` (вкладки + экран дерева поверх).
- `design/tokens.css` — вся палитра (светлая/тёмная по `data-theme`). Новые цвета — только токенами, не хардкодом в компонентах (исключение: сцена и рисунки).
- `ui/` — базовые компоненты (Button, Sheet, Skeleton, ProgressBar, CoinCounter, icons, Toast — `toast()`/`rewardPop()`). Иконки — SVG вручную.
- `scene/` — небо по времени суток (`useTimeOfDay`), холмы, газон с дорожкой (`Lawn`), декор (`Decor.tsx`, он же в витрине лавки), бабочки/светлячки. `shell/` — шапка, tab bar (Сад, Задания, Лавка, Профиль). `screens/` — сад, задания, лавка, дерево, профиль.
- Жизнь сада: `scene/Birds.tsx` (птицы садятся на напоенные деревья, ночью их нет) и `scene/Strollers.tsx` (двое прохожих: гуляют вдвоём или поодиночке, показывают на деревья, сидят на скамейке вдали). Поведение — асинхронные сценарии на `scene/script.ts`, они останавливаются при размонтировании. Деревья читаются через ref, чтобы полив не перезапускал сцену.
- Глубина сада — в `screens/park/layout.ts`: `ROW_Z` (z-index рядов деревьев), `groundZ(y)` и `depthScale(y)` для всего, что стоит на земле между рядами. Новые объекты сцены ставить через них, а не своими z-index.
- Сад: раскладка участков считается в `screens/park/layout.ts` (3 ряда по 2, перспектива). Слоты 0–1 — передний ряд. Таблички имён — в верхнем слое, чтобы кроны их не закрывали.
- Анимации — Framer Motion, только transform/opacity. Haptics — через `haptic.*` из `telegram.ts`.
- Проверка в браузере: `VITE_MOCK=1 npm run dev:web`, параметры `?hour=22` (время суток), `?theme=dark`. Скриншоты — Playwright 390×844.
