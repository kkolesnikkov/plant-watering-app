# 🌿 График полива растений

Локальный трекер полива комнатных растений с авторизацией (email/пароль и Google). Данные хранятся в браузере, сервер не нужен.

[![CI](https://github.com/kkolesnikkov/plant-watering-app/actions/workflows/pages.yml/badge.svg)](https://github.com/kkolesnikkov/plant-watering-app/actions/workflows/pages.yml)

## Ссылки

- **Репозиторий:** https://github.com/kkolesnikkov/plant-watering-app
- **Сайт:** https://kkolesnikkov.github.io/plant-watering-app/

## Стек

| Компонент | Версия |
|---|---|
| React | 19.2.0 |
| Vite | 7.0.0 |
| TypeScript | ~5.9.0 |
| Carbon Design System | 1.120.0 |
| framer-motion | 12.x |
| @supabase/supabase-js | 2.75.0 |

## Возможности

- **Вход по email и паролю** — локальная авторизация (PBKDF2-HMAC-SHA-256, 120 000 итераций).
- **Вход через Google** — OAuth через Supabase Auth (см. переменные окружения).
- **Список растений** — сортировка по срочности: просроченные сверху.
- **Полить** — фиксирует сегодняшнюю дату; отмена действия в течение 5 секунд.
- **Полить все** — массивовый полив всех растений «пора» (просроченные + сегодня).
- **Календарь поливов** — месячная сетка с фактическими и прогнозируемыми событиями, фильтр по растениям.
- **CRUD растений** — добавление, редактирование, удаление (с подтверждением и undo 5 сек).
- **Быстрые интервалы** — чипы 5 / 7 / 10 / 14 дней.
- **Показ пароля** — иконка глаза на экранах входа и регистрации.
- **Тёмная тема** — Carbon `g100`.

## Запуск локально

```powershell
pnpm install
Copy-Item .env.example .env.local
pnpm run dev
```

Dev-сервер стартует на `http://127.0.0.1:5173/`.

```powershell
pnpm run build   # проверка типов + сборка
pnpm run test    # unit-тесты (vitest)
```

Google-вход локально работает, только если адрес `http://127.0.0.1:5173` добавлен как Redirect URL в консоли Supabase (Project Authentication → Providers → Google). Проверяйте в `src/lib/auth.ts`.

## Переменные окружения

Копировать `.env.example` в `.env.local` и заполнить. Не коммитить.

| Имя | Назначение | Откуда взять |
|---|---|---|
| `VITE_SUPABASE_URL` | Адрес проекта Supabase, формат: `https://<id>.supabase.co` (без слэша в конце) | Supabase Dashboard → Settings → API |
| `VITE_SUPABASE_ANON_KEY` | Публичный (publishable) ключ | Supabase Dashboard → Settings → API |

> ⚠️ **Важно:** `VITE_SUPABASE_URL` — только адрес проекта. Значение вида `.../auth/v1/callback` ломает вход: появляется ошибка «OAuth state parameter missing».

> ⚠️ Не используйте `secret` или `service_role` ключ в клиентском коде.

Без этих переменных приложение загружается, но кнопка Google-входа показывает ошибку.

## Тестирование

### Unit (Vitest)

```powershell
pnpm run test
```

**8 файлов, 101 тест.**

| Файл | Что проверяет |
|---|---|
| `src/lib/auth.test.ts` | Регистрация, логин, logout, нормализация email, изоляция аккаунтов |
| `src/lib/auth.security.test.ts` | Истекает/не истекла сессия, `expiresAt`, структура `verifyPassword` |
| `src/lib/calendar.test.ts` | `monthKey`, `monthTitle`, `buildMonthGrid`, `getCalendarEvents` |
| `src/lib/date.test.ts` | `pluralDays` (русские склонения), `daysBetween`, `addDaysISO`, `formatDayWithWeekday` |
| `src/lib/main-scenario.test.ts` | register → login → add plant → water → verify; изоляция двух аккаунтов |
| `src/lib/schedule.test.ts` | `getStatus`, `sortByUrgency`, `dueCount` |
| `src/lib/security.test.ts` | Изоляция растений по userId, generic-ошибка входа, нет plain-text паролей |
| `src/lib/storage.test.ts` | Seed, миграция legacy, изоляция по userId |

### Smoke (Playwright)

```powershell
# Против публичного сайта
$env:SMOKE_BASE_URL = "https://kkolesnikkov.github.io/plant-watering-app/"
$env:SMOKE_TEST_EMAIL = "smoke@test.plant"
$env:SMOKE_TEST_PASSWORD = "<any-strong-password>"
pnpm exec playwright test
```

Сценарии из `e2e/smoke.spec.ts`:

1. Регистрация → виден список из 4 демо-растений и кнопка «+».
2. Добавление растения через sheet → карточка с именем и кнопкой «Полить» в списке.
3. Полив растения → статус меняется на «upcoming» (`.card--upcoming`).
4. Account isolation: Account A видит seed-данные, Account B — пустой список.

> Переменные `SMOKE_TEST_EMAIL` и `SMOKE_TEST_PASSWORD` — тест сам регистрирует вымышленный аккаунт в чистом браузере через локальный PBKDF2. Настоящего аккаунта не требуется.

```powershell
# Против vite preview
pnpm run build
pnpm run preview &
$env:SMOKE_BASE_URL = "http://127.0.0.1:4173/plant-watering-app/"
$env:SMOKE_TEST_EMAIL = "preview@test.plant"
$env:SMOKE_TEST_PASSWORD = "<password>"
pnpm exec playwright test
```

Отчёты и трассировка:

```powershell
pnpm exec playwright show-report   # HTML-отчёт
pnpm exec playwright show-trace    # трассировка падения
```

### Доступность (axe + Playwright)

```powershell
$env:SMOKE_BASE_URL = "https://kkolesnikkov.github.io/plant-watering-app/"
$env:SMOKE_TEST_EMAIL = "a11y@test.plant"
$env:SMOKE_TEST_PASSWORD = "<password>"
pnpm exec playwright test a11y
```

Проверяются 6 экранов по правилам `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`:

| Экран | Класс |
|---|---|
| Вход (login mode) | `.auth` |
| Регистрация (register mode) | `.auth` |
| Список растений | `.app` |
| Календарь | `.calendar` |
| Форма создания растения | `.sheet` |
| Подтверждение удаления | `.confirm-dialog` |

Анимации framer-motion отключаются перед каждым проверочным блоком (`animation: none !important`).

## CI/CD

`.github/workflows/pages.yml` — 3 задачи, запускаются на push/PR в `main`:

1. **check** («Tests + Build») — `tsc --noEmit`, `pnpm run test`, `pnpm run build` (секреты `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY`). На push в `main` загружает `./dist` как Pages-артефакт.
2. **deploy** — развёртывает артефакт через `actions/deploy-pages@v4` на GitHub Pages.
3. **smoke** — запускает Playwright smoke-тесты против URL из `deploy` (секреты `SMOKE_TEST_EMAIL`, `SMOKE_TEST_PASSWORD`). На падение загружает `playwright-report` как артефакт.

Секреты GitHub (только что используются в CI):

| Секрет | Где используется |
|---|---|
| `VITE_SUPABASE_URL` | jobs.check → Build |
| `VITE_SUPABASE_ANON_KEY` | jobs.check → Build |
| `SMOKE_TEST_EMAIL` | jobs.smoke → Playwright |
| `SMOKE_TEST_PASSWORD` | jobs.smoke → Playwright |

## Безопасность

Краткий аудит (на момент последнего обновления):

- Привилегированных ключей (`secret`, `service_role`) в репозитории, коде и истории коммитов нет. Только `VITE_SUPABASE_ANON_KEY` (публичный).
- Конфигурация Supabase вынесена в переменные окружения (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`), коммитится только `.env.example`.
- Пароли хранятся как PBKDF2-HMAC-SHA-256 хеш (120 000 итераций, 16 байт соль). Plain-text паролей в `localStorage` нет.
- Сообщения об ошибке входа одинаковые для «нет аккаунта» и «неверный пароль» («Неверный email или пароль») — нет enumeration по email.
- Срок сессии — 30 дней.
- RLS не применим: приложение не обращается к таблицам Supabase.
- Подробности и обнаруженные ограничения — в [docs/security-audit.md](docs/security-audit.md).

## Ограничения

- Данные (аккаунты, растения, история поливов) живут только в `localStorage` текущего браузера и профиля. Синхронизации между устройствами и резервных копий нет.
- Локальная авторизация не защищает данные от человека с прямым доступом к браузеру/устройству. XSS и расширения браузера тоже получают доступ к `localStorage`.
- Восстановления пароля и смены email нет.
- Локальный аккаунт и Google-аккаунт с одним email — это разные сущности с независимыми наборами растений.
- GitHub Pages не позволяет задавать заголовки безопасности (CSP, HSTS и т.п.).
- Google-вход: <СТАТУС ПУБЛИКАЦИИ OAuth: заполнить вручную>.

## Структура проекта

```
.
├── .github/workflows/pages.yml   — CI: check → deploy → smoke
├── docs/                          — (создаётся)
│   └── security-audit.md
├── e2e/
│   ├── a11y.spec.ts              — axe-core accessibility audit
│   ├── helpers.ts                — общий хелпер регистрации
│   └── smoke.spec.ts             — smoke-сценарии
├── src/
│   ├── lib/
│   │   ├── auth.ts               — PBKDF2, сессии
│   │   ├── auth.security.test.ts — сессия expiresAt
│   │   ├── calendar.ts           — сетка, события календаря
│   │   ├── calendar.test.ts
│   │   ├── date.ts               — утилиты дат
│   │   ├── date.test.ts
│   │   ├── main-scenario.test.ts — register → login → add → water
│   │   ├── schedule.ts           — статусы, сортировка
│   │   ├── schedule.test.ts
│   │   ├── security.test.ts      — изоляция, generic-ошибки
│   │   └── storage.ts            — localStorage, seed
│   ├── components/               — React-компоненты
│   ├── hooks/                    — useAuth, usePlants, useToday
│   └── data/                     — датасет растений
├── .env.example
├── playwright.config.ts
├── package.json
└── vite.config.ts                — base: /plant-watering-app/
```

## Документы

- [PRD.md](PRD.md) — продуктовое описание
- [DESIGN.md](DESIGN.md) — дизайн-спецификация
- [PLAN-v1.1.md](PLAN-v1.1.md) — план работ v1.1
- [PLAN-v1.2.md](PLAN-v1.2.md) — план работ v1.2
