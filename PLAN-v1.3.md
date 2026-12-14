# PLAN-v1.3 — экспорт/импорт данных и выгрузка .ics

- **Дата:** 2026-12-14
- **Связанные документы:** [PRD.md](PRD.md), [DESIGN.md](DESIGN.md), [PLAN-v1.2.md](PLAN-v1.2.md) (выполнен)
- **Статус:** реализация

## 1. Цель

Добавить пользователю возможность выгружать свои данные (растения + история поливов) в JSON, импортировать их обратно с валидацией, а также выгружать будущие поливы в формате `.ics` для подгрузки в внешний календарь. Всё в рамках тёмной темы DESIGN.md, на компонентах `@carbon/react`, без рефакторинга существующего кода.

## 2. Что входит

### 2.1 Экспорт в JSON

- Функция `exportData(userId: string, plants: Plant[], history: WateringEvent[]): ExportData` в `src/lib/export.ts`.
- Формат export:
  ```json
  {
    "version": "1.3",
    "exportedAt": "2026-12-14",
    "plants": [...],
    "history": [...]
  }
  ```
- Экспортируются **только** растения и история текущего пользователя (`userId`), **без** паролей, хешей, солей, других аккаунтов.
- `plants` и `history` — чистые массивы (без обёрток).
- Функция-хелпер `downloadJSON(data, filename)` — генерирует Blob, создаёт `<a>` и кликает.

### 2.2 Импорт из JSON

- Функция `importData(jsonText: string): { ok: true; plants: Plant[]; history: WateringEvent[] } | { ok: false; error: string }` в `src/lib/export.ts`.
- Валидация структуры:
  - `version` — строка, начинается с `1.`
  - `plants` — массив Plant (проверка через `isPlant` из `storage.ts`)
  - `history` — массив WateringEvent (проверка через `isWateringEvent` из `storage.ts`)
- При ошибке — возврат текста ошибки.
- UI: перед заменой данных показать `ConfirmDialog` (подтверждение поверх sheet).
- После подтверждения — заменить `plants` и `history` через setState в `usePlants`.
- Ошибка импорта — показать `InlineNotification` kind="error" вверху списка.

### 2.3 Экспорт в .ics

- Функция `exportCalendarICS(plants: Plant[], today: string): string` в `src/lib/ics.ts`.
- Использует логику `getCalendarEvents` из `src/lib/calendar.ts` для расчёта будущих событий:
  - Для каждого растения прогнозируем даты от `lastWateredAt` с шагом `intervalDays`.
  - Показываем события от `today` до `today + 90 дней`.
- Формат .ics (RFC 5545):
  - `VEVENT` для каждой будущей даты полива.
  - `RRULE:FREQ=WEEKLY;INTERVAL=1` для повторяющихся событий (используя `intervalDays`).
  - `SUMMARY: Полить {plant name}`.
  - `DTSTART` без часового пояса (floating time), корректные даты без сдвига.
  - `DESCRIPTION` с датой в формате `дд.мм.гггг`.
- Функция-хелпер `downloadICS(icsText, filename)` — генерирует Blob и скачивает.

### 2.4 UI

- Кнопки «Экспорт JSON», «Импорт JSON», «Экспорт .ics» в шапке (`app__header`), справа от иконок календаря/выхода.
- Компонент `ExportMenu` — Carbon `Menu` + `MenuItem`, или набор кнопок.
- Импорт: скрытый `<input type="file" accept=".json">`, триггер через Carbon `FileUploaderButton`.
- Подтверждение импорта — кастомный ConfirmDialog поверх затемнённого фона (как удаление).
- Дизайн: тёмная тема, Carbon `g100`, тач-цели ≥ 44 px, тексты на русском.

### 2.5 Тесты

- **Vitest:**
  - Круговой тест экспорта и импорта: экспорт → импорт того же userId → совпадение plants + history.
  - Валидация плохого файла: пустой JSON, отсутствие `plants`, неверный `version`.
  - Формат .ics: проверка наличия `BEGIN:VCALENDAR`, `END:VCALENDAR`, `VEVENT`, `RRULE`.
- **Playwright:**
  - Сценарий: авторизация → экспорт JSON → проверка скачанного файла → импорт того же файла → проверка что растения на месте.

## 3. Что НЕ входит

- Импорт/экспорт пользователей/аккаунтов.
- Синхронизация с облаком.
- Настройка диапазона дат .ics (захардкожено 90 дней).
- Извлечение даты последнего полива из .ics обратно.
- Рефакторинг `usePlants`, `storage.ts`, `App.tsx`.
- Поддержка светлой темы.
- Экспорт фото в отдельный файл (фото остаются dataURL в JSON).

## 4. Файлы для создания/изменения

| Файл | Действие | Описание |
|---|---|---|
| `src/lib/export.ts` | **Создать** | Экспорт/импорт JSON |
| `src/lib/ics.ts` | **Создать** | Генерация .ics |
| `src/components/ExportMenu.tsx` | **Создать** | Меню кнопок экспорта/импорта |
| `src/components/ConfirmImport.tsx` | **Создать** | Диалог подтверждения импорта |
| `src/App.tsx` | **Изменить** | Добавить ExportMenu, состояние импорта |
| `src/lib/export.test.ts` | **Создать** | Vitest-тесты |
| `e2e/export-import.spec.ts` | **Создать** | Playwright-сценарий |
| `src/index.css` | **Изменить** | Стили для ExportMenu и ConfirmImport |

## 5. Проверки

- `tsc --noEmit` без ошибок.
- `pnpm run test` — все Vitest-тесты проходят.
- `pnpm run build` — сборка без ошибок.
- Экспорт: JSON содержит `version`, толькоplants+history текущего userId.
- Импорт: валидация структуры, ошибка на плохом файле, подтверждение перед заменой.
- .ics: корректные даты, RRULE для повторения, floating time.
- UI: тёмная тема, Carbon g100, тач-цели ≥ 44 px, тексты на русском.
- Плейтест: кнопки видны и нажимаемы на ширине 390 px.

## 6. Риски

- **Large dataURL в JSON:** фото остаются dataURL, файл может быть большим. Ничего не меняем.
- **ICS RRULE:** Carbon/календари не все понимают `FREQ=WEEKLY` с произвольным интервалом. Используем `RRULE:FREQ=WEEKLY;INTERVAL=1;BYDAY=...` или просто повторяем VEVENT для каждой даты (проще и надёжнее).
- **Confirmation dialog:** нужно не перекрывать PlantSheet, а показывать поверх. Используем existing pattern из PlantSheet delete confirmation.
- **File input accessibility:** `FileUploaderButton` из Carbon — стандартный компонент, поддержка хорошая.

## 7. Подход к .ics

Самый надёжный подход — генерировать отдельный `VEVENT` для каждой даты в диапазоне 90 дней (без RRULE), так как `intervalDays` может быть любым (5, 7, 10, 14 и т.д.), и стандартный RRULE не покрывает произвольные интервалы красиво.

Каждый VEVENT:
```
BEGIN:VEVENT
DTSTART;VALUE=DATE:20261214
SUMMARY:Полить Монстера
DESCRIPTION:14 декабря 2026
END:VEVENT
```

Это гарантирует корректное отображение в любом календаре без проблем с часовыми поясами.
