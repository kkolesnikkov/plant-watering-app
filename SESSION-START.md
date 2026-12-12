# Контекст проекта «Полив» — готовый к переходу в новую сессию

**Дата:** 2026-12-12
**Стек:** React 19 + Vite 7 + TypeScript 5.9 + Carbon Design System 1.120 + framer-motion 12.43
**Тема:** Тёмная (чёрный фон `#000`, зелёный акцент `#9ad68e`, поверхности `#111`/`#1a1a1a`)
**Рабочая директория:** `C:\Users\fedor\Desktop\я во вшэ, аа\UX\ИДЗ-1 по вайбкодингу`

## Окружение

Node и pnpm **не в PATH** — используйте абсолютные пути:
- `C:\Users\fedor\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe`
- `C:\Users\fedor\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs`

**Команды:**
```
# Установить зависимости
C:\Users\fedor\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe "C:\Users\fedor\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs" install
# Сборка
"C:\Users\fedor\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe" "C:\Users\fedor\Desktop\я во вшэ, аа\UX\ИДЗ-1 по вайбкодингу\node_modules\typescript\bin\tsc" --noEmit
"C:\Users\fedor\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe" "C:\Users\fedor\Desktop\я во вшэ, аа\UX\ИДЗ-1 по вайбкодингу\node_modules\vite\bin\vite.js" build
# Dev-сервер (background job)
"C:\Users\fedor\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe" "C:\Users\fedor\Desktop\я во вшэ, аа\UX\ИДЗ-1 по вайбкодингу\node_modules\vite\bin\vite.js" dev --host 127.0.0.1
```

## Структура (ключевые файлы)

```
src/
├── App.tsx                          — PlantsApp + AuthScreen + IntroLoadingScreen (intro → auth → app)
├── carbon.scss                      — @use '@carbon/react'
├── index.css                        — Тёмная тема, все стили компоновки
├── types.ts                         — Plant, PlantFormValues, AuthUser, WateringEvent
├── assets/                          — 9 intro-фото (дрейфующие на экране загрузки)
├── components/
│   ├── AuthScreen.tsx               — Экран входа/регистрации (анимирован)
│   ├── CalendarScreen.tsx           — Календарь (анимирован)
│   ├── DriftingGallery.tsx          — Фон intro-экрана (фото дрейфуют)
│   ├── IntroLoadingScreen.tsx       — Экран загрузки (3 сек, прогресс-бар)
│   ├── PlantAutocomplete.tsx        — Автокомплит растений (импортирует pluralDays из date.ts)
│   ├── PlantCard.tsx                — Карточка растения (aria-label на кнопке «Полить»)
│   ├── PlantSheet.tsx               — Форма: img превью если photo, emoji если emoji
│   └── UndoToast.tsx                — Отмена действий (анимирован)
├── hooks/
│   ├── useAuth.ts                   — Хук авторизации
│   ├── usePlants.ts                 — CRUD для растений + история
│   └── useToday.ts                  — Дата, обновляется каждую минуту
├── lib/
│   ├── auth.ts                      — PBKDF2, регистрация/вход/сессия
│   ├── calendar.ts                  — Месячная сетка, события
│   ├── date.ts                      — Форматирование дат, pluralDays, formatDayWithWeekday
│   ├── id.ts                        — randomUUID
│   ├── photo.ts                     — Сжатие до 400px
│   ├── schedule.ts                  — Статусы растений, сортировка
│   └── storage.ts                   — localStorage (закрытые функции)
└── data/
    ├── plants.json                  — Plantfolio датасет
    ├── plantsIndex.ts               — Поиск по PlantFolio-датасету
    └── russianNames.ts              — RUSSIAN_NAMES (исправлены опечатки)
```

## Что реализовано

### Функции v1 (из PRD) — 17/17 ✅
1. ✅ Список растений с сортировкой по сречности
2. ✅ «Полить» — фиксирует дату, следующая = +N дней
3. ✅ Добавление / редактирование / удаление с попапом подтверждения
4. ✅ Подсчёт просрочки
5. ✅ Сжатие фото до 400px JPEG ~0.7
6. ✅ localStorage для каждого аккаунта отдельно
7. ✅ Демо-данные (4 растения)
8. ✅ Заметка
9. ✅ Дата следующего полива с днём недели
10. ✅ Приглушённая кнопка «Полить» если рано
11. ✅ Статусы пересчитываются при фокусе/возврате
12. ✅ Локальная авторизация (PBKDF2, сессия)
13. ✅ Календарь с точками событий
14. ✅ Отмена действий (5 сек)
15. ✅ Быстрые интервалы (5/7/10/14)
16. ✅ Показ пароля (глаз)
17. ✅ «Полить все» при 2+ растениях

### Intro / Экран загрузки (2026-12-12)
- **IntroLoadingScreen** — 3 секунды, fade-in, drift-gallery из 9 фото (67×67px, opacity 0.25, grayscale 60%, плавный дрейф через sin/cos с разной фазой и амплитудой)
- **Прогресс-бар** — зелёная полоска `var(--accent)`, 200px, заполняется 0→100% за 3 сек
- Фразы «График полива» и «Отслеживайте уход за растениями»
- FAB (кнопка «+») вынесена из `motion.div` с transform — не дергается при переходах между экранами

### Миграция на Carbon
- Все элементы UI — Carbon (`Tag`, `Button`, `TextInput`, `NumberInput`, `DatePicker`, `TextArea`, `FileUploaderButton`, `InlineLoading`, `InlineNotification`)
- Тёмная тема с зелёными токенами Carbon
- Форма — `noValidate` (своя валидация)

### Анимации (framer-motion 12.43)
- **Экраны:** Auth ↔ PlantsApp, List ↔ Calendar — slide transition
- **PlantSheet:** backdrop fade, dialog spring, поля stagger, confirm-dialog spring
- **PlantCard:** enter/exit с layout, li с slide
- **UndoToast:** spring animation
- **AuthScreen:** stagger fields, confirm password AnimatePresence, error animate
- **Calendar:** daylist AnimatePresence mode="wait" (fade)

## Фиксы качества (2026-12-12)
- ✅ PlantAutocomplete.tsx: `React.ChangeEvent` → `import type { ChangeEvent, KeyboardEvent }`, `pluralDays` импортирован из `date.ts` (удалён дубликат)
- ✅ PlantCard.tsx: добавлен `aria-label="Полить «{name}»"` на кнопку «Полить»
- ✅ PlantSheet.tsx: превью фото рендерит `<img>` если `photo` (как в карточке), кнопка «Убрать фото» появляется и при photo, и при emoji
- ✅ CalendarScreen.tsx: добавлен `.cal-filter:focus-visible` с акцентной обводкой
- ✅ Intro duration вынесен в константу `INTRO_DURATION = 3000` в App.tsx
- ✅ storage.ts: убраны `export` с `storageKeyFor`, `historyKeyFor`, `isPlant`, `isWateringEvent`, `seedPlants` (используются только внутри)
- ✅ russianNames.ts: исправлены опечатки (`ДраценаMarginata` → `Драцена Marginata`, `Пseudoзилия` → `Псевдозилия`, `Пееромия` → `Пеперомия`, `Синдпсус` → `Сциндапсус`, `Штаманта` → `Строманта`, и др.)
- ✅ Удалён CircleGallery.tsx (мёртвый код, ни разу не импортировался)

## Ключевые CSS-токены

```css
:root {
  --bg: #000000;
  --surface: #111111;
  --surface-raised: #1a1a1a;
  --text: #ffffff;
  --muted: #8a8a8a;
  --line: #2a2a2a;
  --accent: #9ad68e;
}
```

## Ключевые CSS-классы
- `#root` — max-width 480px, padding 20px
- `.card` — flex row, 144x144 фото, border-bottom
- `.sheet-backdrop` — fixed inset, backdrop blur 8px
- `.undo-toast` — fixed bottom
- `.intro` — fixed overlay (z-index 100), drifting photos + content
- `.drift-gallery__item` — 67×67px, grayscale, opacity 0.25
- `.intro__bar` / `.intro__bar-fill` — прогресс-бар
- `.cal-filter:focus-visible` — акцентная обводка

## Локальные ключи
```
plant-watering:auth:v1         — { users: AuthUser[] }
plant-watering:session:v1      — { userId, createdAt }
plant-watering:v1:<userId>     — Plant[]
plant-watering:history:v1:<userId> — WateringEvent[]
```

## Зависимости
```json
{
  "dependencies": {
    "@carbon/icons-react": "^11.92.0",
    "@carbon/react": "^1.120.0",
    "@fontsource/inter": "5.3.0",
    "framer-motion": "^12.43.0",
    "react": "^19.2.0",
    "react-dom": "^19.2.0",
    "react-is": "^19.3.1"
  },
  "devDependencies": {
    "@types/react": "^19.2.0",
    "@types/react-dom": "^19.2.0",
    "@vitejs/plugin-react": "^5.0.0",
    "sass": "^1.108.1",
    "typescript": "~5.9.0",
    "vite": "^7.0.0"
  }
}
```

## Статус

**Сборка проходит:** `tsc --noEmit` ✅, `vite build` ✅ (JS 1.84 MB, CSS 1.24 MB)
**Dev-сервер:** http://127.0.0.1:5173/

**Поток приложения:** Intro (3 сек, drift-gallery) → Auth (вход/регистрация) → PlantsApp (список ↔ календарь)

**Ограничения:**
- `@reactbits-starter/circle-gallery-tw` отсутствует в npm (pro/premium компонент) — реализован кастомный DriftingGallery
- ДШ (DSH): Node/pnpm по абсолютным путям, не в PATH, esbuild/песочница блокирует fswatch (используется polling)
