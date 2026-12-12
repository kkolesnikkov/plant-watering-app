# 🌿 График полива растений

React 19 + Vite 7 + TypeScript 5.9 + Carbon Design System + framer-motion.
Тёмная тема, локальная авторизация (PBKDF2), отслеживание расписания полива.

[![CI](https://github.com/kkolesnikkov/plant-watering-app/actions/workflows/pages.yml/badge.svg)](https://github.com/kkolesnikkov/plant-watering-app/actions/workflows/pages.yml)

## Ссылки

- **GitHub Pages:** https://kkolesnikkov.github.io/plant-watering-app/
- **GitHub repo:** https://github.com/kkolesnikkov/plant-watering-app

## Основные сценарии

1. **Регистрация / Вход** — первый запуск предлагает создать аккаунт
2. **Список растений** — сортировка по срочности (просроченные сверху)
3. **Полить** — фиксирует дату, показывает next watering date
4. **Календарь** — точки событий по дням, фильтры по растениям
5. **Добавить / Редактировать / Удалить** — с подтверждением и undo (5 сек)

## Запуск локально

```bash
# Установка зависимостей
pnpm install

# Dev-сервер
pnpm run dev

# Сборка
pnpm run build

# Тесты
pnpm run test
```

## Тесты

| Файл | Покрытие |
|---|---|
| `src/lib/date.test.ts` | Утилиты дат, русские склонения |
| `src/lib/schedule.test.ts` | Статусы, сортировка, подсчёт просрочки |
| `src/lib/storage.test.ts` | Seed, миграция legacy, изоляция по userId |
| `src/lib/calendar.test.ts` | Grid, события календаря, диапазоны |
| `src/lib/auth.test.ts` | Регистрация, логин, logout, изоляция аккаунтов |
| `src/lib/main-scenario.test.ts` | Полный сценарий: register → add → water |

**Всего тестов:** 86 | **Пройдено:** 86 ✅

## Архитектура

```
src/
├── lib/           — чистые функции (нет DOM)
│   ├── auth.ts    — PBKDF2, сессии
│   ├── storage.ts — localStorage, seed
│   ├── schedule.ts — статусы полива
│   ├── calendar.ts — events, grid
│   └── date.ts    — утилиты дат
├── components/    — React-компоненты
├── hooks/         — useAuth, usePlants, useToday
└── data/          — датасет растений, русские имена
```

Все данные хранятся в `localStorage` браузера, привязаны к userId.
Нет внешних API-ключей, нет секретов.
