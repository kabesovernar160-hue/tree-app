# Этап 2 — план

Цель: из MVP сделать приложение уровня App Store. У пользователя есть парк из нескольких деревьев, и за каждым он ухаживает отдельно.

Работу делят **два исполнителя**:
- **Часть A**: бэкенд, бот, монеты, рисунки деревьев.
- **Часть B**: оболочка приложения, экраны, дизайн-система.

Граница между частями — **контракт** (раздел 5). Его коммитят первым, обе части опираются на него.

---

## 1. Экраны и навигация

| Экран | Что на нём | Часть |
|---|---|---|
| **Шапка (на всех экранах)** | Заголовок экрана + счётчик монет 🪙 (анимированное число) | B |
| **Tab bar** | Парк · Магазин · Профиль. SVG-иконки, активная вкладка «подпрыгивает», под ней пилюля-индикатор (`layoutId`) | B |
| **Парк** | Небо по времени суток → холмы → газон с 6 участками. Горизонтальный скролл со snap. На каждом дереве капля-индикатор воды. Пустой участок — грядка с пульсирующим «+» | B |
| **Шторка «Посадить»** | Bottom sheet (свайп вниз закрывает): 4 карточки видов с превью последней стадии, поле имени, кнопка «Посадить» | B |
| **Экран дерева** | Крупное дерево на своей мини-сцене, имя, вид, стадия, прогресс до следующей стадии, вода, streak, дата посадки, большая кнопка «Полить» (капли + haptic) или таймер | B |
| **Профиль** | Аватар и имя из Telegram, сколько деревьев посажено, лучший streak, монеты | B |
| **Магазин** | Заглушка: иллюстрация + «Скоро откроется» | B |
| **Скелетоны** | Для парка, экрана дерева и профиля | B |

Переходы: вкладки переключаются плавным fade+slide. Экран дерева открывается как push справа, кнопка «Назад» Telegram (`BackButton`) закрывает его.

## 2. Дизайн

**Шрифт:** Nunito (вес 600/700/800), подключается локально через `@fontsource/nunito`, без внешних CDN.

**Палитра** (CSS-переменные в `apps/web/src/design/tokens.css`):

| Токен | Светлая | Тёмная | Назначение |
|---|---|---|---|
| `--bg` | `#FFF6E5` | `#1C2230` | фон приложения (тёплый крем / ночная синь) |
| `--surface` | `#FFFFFF` | `#262D3D` | карточки, шторка |
| `--text` | `#3B2F2A` | `#F4ECDF` | основной текст (тёплый коричневый) |
| `--text-muted` | `#8C7B6E` | `#A59A8C` | подписи |
| `--primary` | `#4CB050` | `#5CC260` | основная кнопка, активная вкладка |
| `--primary-dark` | `#3A8F3E` | `#46A04A` | нижняя «3D»-грань кнопок |
| `--accent` | `#FF9F43` | `#FFB066` | streak, акценты |
| `--water` | `#4FB3FF` | `#6CC1FF` | вода, капли |
| `--coin` | `#FFC83D` | `#FFD466` | монеты |
| `--danger` | `#F06B5B` | `#FF8577` | «хочет пить» |
| `--grass` / `--grass-dark` | `#8ED16F` / `#6BB54F` | `#4E7F44` / `#3D6636` | газон |
| `--soil` | `#B07A52` | `#7C5639` | участки |

Тема Telegram: из `colorScheme` выбирается светлый или тёмный набор. Цвета `themeParams` используются только для системной обвязки (`setHeaderColor`, `setBackgroundColor`). Свою тёплую палитру сохраняем, иначе вид будет «как веб».

**Небо по локальному времени:**
- утро, 5–11: персиковый → голубой;
- день, 11–17: голубой;
- вечер, 17–21: оранжевый → сиреневый;
- ночь, 21–5: тёмно-синий, звёзды, луна.

Смена неба плавная. Раз в минуту проверяем, не сменилась ли часть суток.

**Стиль UI:**
- скругления 20–28px;
- кнопки «пухлые»: нижняя грань темнее, при нажатии `scale 0.96`;
- тени мягкие и тёплые;
- зоны нажатия не меньше 48px;
- учитываются safe area (`env(safe-area-inset-*)` + `WebApp.safeAreaInset/contentSafeAreaInset`);
- вызываются `expand()`, `disableVerticalSwipes()`.

**Деревья (SVG, 4 вида × 8 стадий):** семечко → проросток → росток → саженец → молодое → взрослое → большое → вековое. Каждое дерево индивидуально (`seed = tree.id`): пропорции, густота, наклон, оттенок, цвет плодов.

| Вид | Силуэт | Цвета |
|---|---|---|
| Дуб `oak` | широкая округлая крона из «облаков», толстый ствол | глубокий зелёный |
| Сакура `sakura` | раскидистая крона, тёмный изогнутый ствол | розовые облака, лепестки |
| Ель `spruce` | ярусы-треугольники | сине-зелёный, светлые блики на ярусах |
| Яблоня `apple` | округлая крона | зелень; на стадии 5 цветёт, с 6-й плодоносит (цвет яблок свой у каждого дерева) |

Анимации (Framer Motion):
- покачивание на ветру: крона вращается ±1.5° вокруг основания ствола, у каждого дерева своя фаза;
- при поливе листья дрожат, падают капли;
- переход на новую стадию: старая стадия сжимается, новая «вырастает» со spring, вокруг искры;
- когда дереву нужна вода, крона опускается, цвет тускнеет.

## 3. База данных (Prisma)

```prisma
model User {
  id         Int      @id @default(autoincrement())
  telegramId BigInt   @unique
  firstName  String?
  photoUrl   String?
  coins      Int      @default(0)
  createdAt  DateTime @default(now())
  trees      Tree[]
  coinTxs    CoinTransaction[]
}

model Tree {
  id             Int       @id @default(autoincrement())
  userId         Int
  user           User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  species        String    // oak | sakura | spruce | apple
  name           String
  slotIndex      Int
  growthPoints   Int       @default(0)
  stage          Int       @default(0)   // кэш, пересчитывается при поливе
  water          Int       @default(100) // кэш на момент последнего полива; актуальное значение считается по времени
  lastWateredAt  DateTime?
  plantedAt      DateTime  @default(now())
  streak         Int       @default(0)
  bestStreak     Int       @default(0)
  lastStreakDate String?
  lastReminderAt DateTime?
  @@unique([userId, slotIndex])
}

model CoinTransaction {
  id        Int      @id @default(autoincrement())
  userId    Int
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  amount    Int
  reason    String   // 'tree_income' | ...
  treeId    Int?
  createdAt DateTime @default(now())
}
```

**Миграция:** существующее дерево пользователя превращается в `oak`, имя «Дуб», `slotIndex 0`.

`stage` и `water` хранятся, как просили, но **источник правды — расчёт на сервере по времени**: в API всегда уходят пересчитанные значения.

**Конфиг** (`packages/shared/src/config.ts`): `maxSlots: 6`, виды деревьев, лимит длины имени (1–16 символов).

**Монеты:** модуль `apps/server/src/economy/` с одной функцией `calculateDailyIncome(tree) → 0` (заглушка) и `credit(userId, amount, reason)`. Начисления пока не запускаются. Задача записана в ROADMAP.

## 4. Бот
Напоминание отправляется **по каждому дереву** отдельно: «🌸 Сакура Айя хочет пить!». Если пить хотят несколько деревьев, приходит одно сообщение со списком. Кнопка в сообщении открывает Mini App.

## 5. Контракт между частями (коммитится первым, в части A)
- `packages/shared/src/api.ts` — типы `TreeDto`, `ParkDto`, `MeDto`, `PlantRequest`.
- `packages/shared/src/species.ts` — `SPECIES` (id, название, эмодзи, описание).
- `apps/web/src/api/` — клиент + **мок** (`VITE_MOCK=1`), чтобы часть B работала без бэкенда.
- `apps/web/src/art/TreeArt.tsx` — компонент с зафиксированными props, пока простая заглушка:
  ```ts
  <TreeArt species stage water? watering? size? swayPhase? seed? />
  ```
  `TreeArt` рисует дерево **без земли** и с основанием ствола в нижнем центре viewBox. Землю и участок рисует часть B.
- Зависимости web: `framer-motion`, `@fontsource/nunito`, `react-router` не нужен (свой стек экранов).

**API:**

| Метод | Ответ |
|---|---|
| `GET /api/me` | `MeDto { firstName, photoUrl, coins, treesPlanted, bestStreak }` |
| `GET /api/park` | `ParkDto { maxSlots, trees: TreeDto[], serverTime }` |
| `POST /api/trees` `{species, name, slotIndex}` | `TreeDto` (ошибки: 400 `invalid`, 409 `slot_taken`) |
| `GET /api/trees/:id` | `TreeDto` (404 `not_found`) |
| `POST /api/trees/:id/water` | `TreeDto & { stageUp: boolean }` (429 `cooldown`) |

`TreeDto`: `id, species, name, slotIndex, stage, stageName, growthPoints, nextStageAt, water, thirsty, streak, bestStreak, canWater, nextWaterAt, plantedAt`.

## 6. Кто что делает

**Часть A — я (Claude в этой сессии):**

| Ветка | Блок |
|---|---|
| `feat/s2-contract` | контракт (раздел 5) — **первым** |
| `feat/s2-backend` | Prisma, миграция, API парка/деревьев, тесты |
| `feat/s2-coins` | монеты: модель, `economy`, `/api/me` |
| `feat/s2-tree-art` | `TreeArt`: 4 вида × 8 стадий, индивидуальность по `seed`, ветер, полив, рост |
| `feat/s2-bot` | напоминания по деревьям |

Плюс обновление CLAUDE.md, README, ROADMAP.

**Часть B — друг (см. `HANDOFF-2.md`):**

| Ветка | Блок |
|---|---|
| `feat/s2-navigation` | дизайн-система, шрифт, шапка с монетами, tab bar, переходы, safe area, тема |
| `feat/s2-park` | сцена-парк, небо, слоты, скролл, bottom sheet посадки |
| `feat/s2-tree-screen` | экран дерева, кнопка полива, haptic, таймер |
| `feat/s2-profile` | профиль, заглушка магазина, скелетоны |

**Файлы не пересекаются:**
- A трогает `packages/shared`, `apps/server`, `apps/bot`, `apps/web/src/art/`;
- B трогает всё остальное в `apps/web`.

## 7. Порядок и слияние
1. A пушит `feat/s2-contract` в интеграционную ветку `stage-2`.
2. B стартует от `stage-2` и работает на моке.
3. Каждый блок оформляется отдельным PR в `stage-2`. Перед PR: `npm test && npm run typecheck && npm run build` и ручной прогон в браузере.
4. Когда всё влито, `stage-2` сливается в рабочую ветку и Render деплоит.
