---
version: alpha
name: Полив
description: "Тёмный редакционный трекер полива: чистый чёрный фон, крупный Inter с кириллицей, плоские строки с тонкими линиями, белая инверсная основная кнопка и единственный зелёный акцент."
---

# Полив — DESIGN.md

## Overview

Тёмный, редакционный, контент-first интерфейс. Никаких карточек с тенями,
градиентов и декора: чистый чёрный фон, крупная типографика, воздух, тонкие
линии и один зелёный акцент. Основное действие — белая инверсная кнопка;
зелёный отмечает только успех, активные ссылки и акцентные состояния.

- Тема только тёмная. Светлая версия не предусмотрена.
- Аудитория: один человек, телефон в руке рядом с горшком.
- Компоненты — `@carbon/react`; каркас, строки списка и шторка — кастомные.
- Стиль вдохновлён референсом, но функции остаются из PRD v1: список, полив,
  добавление/правка/удаление. Нижние табы, лента, профили, поиск, аватары
  и сетка изображений не переносятся.

## Colors

Основа — чистый монохром: чёрный фон, белый текст, поверхности `#111111` и
`#1a1a1a`, тонкие линии `#2a2a2a`. Единственный акцент — светло-зелёный
`#9ad68e`, и только для успеха, активных ссылок и фокуса.

Контраст проверен: белый на чёрном 21:1, вторичный `#8a8a8a` на чёрном 6.08:1
и на поверхности 5.04:1, зелёный на чёрном 12.38:1. Статусные лейблы усилены,
чтобы не теряться на чёрном: «просрочено» — 8.94:1, «сегодня» — 11.55:1,
плюс тонкая внутренняя обводка в тон текста.

```yaml
colors:
  background: "#000000"
  surface: "#111111"
  surface-raised: "#1a1a1a"
  text-primary: "#ffffff"
  text-secondary: "#8a8a8a"
  hairline: "#2a2a2a"
  primary: "#ffffff"
  primary-hover: "#f2f2f2"
  primary-active: "#e0e0e0"
  on-primary: "#000000"
  accent: "#9ad68e"
  accent-surface: "#101e0f"
  danger: "#ff8a80"
  danger-surface: "#1a0504"
  warning: "#f0c674"
  warning-surface: "#1a1004"
  tag-overdue-surface: "#2a0b08"
  tag-overdue-text: "#ff9a91"
  tag-today-surface: "#2a1d08"
  tag-today-text: "#ffd27a"
  neutral-surface: "#1a1a1a"
  focus: "#9ad68e"
  overlay: "rgba(0, 0, 0, 0.55)"
```

## Typography

Единственное семейство — **Inter** (OFL), с полной кириллицей. Подключается
самостоятельно через `@fontsource/inter` 5.3.0, сабсеты `cyrillic-400/500/600`
и `latin`; фолбэк — системный sans-serif. Крупный плотный заголовок, спокойный
основной текст. Трекинг увеличен на 2 % (`0.02em`) для всего текста; у display
он остаётся отрицательным, но мягче — `-0.01em`.

```yaml
typography:
  display:
    fontFamily: Inter
    fontSize: 40px
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: -0.01em
  heading:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.02em
  title:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0.02em
  body:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0.02em
  status:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: 0.02em
  label:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: 0.02em
  caption:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0.02em
  button:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0.02em
```

## Layout

Одна колонка до 480 px, боковые поля 20 px. Заголовок экрана — 40 px / 600,
трекинг `-0.01em`, всегда слева сверху на одной линии (`x = 20`, `y = 23`);
не центрируй заголовки между иконками. Строки растений — плоские, без
карточек: 16 px по вертикали и тонкая линия `{colors.hairline}` снизу.
Нижний запас — 96 px под квадратную кнопку «+».

```yaml
spacing:
  none: 0px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  "2xl": 32px
  page: 20px
  safe-bottom: 96px
  content-max: 480px
```

## Elevation & Depth

Глубины почти нет: ни градиентов, ни «стекла», ни объёмных карточек.
Иерархия — контраст, масштаб, тонкие линии, затемнение и размытие фона.
Попап растения и подтверждение удаления — панели `{colors.surface}` с границей
`{colors.hairline}`, радиусом 4 px и мягкой тенью; фон — `{colors.overlay}` +
`blur(8px)`.

- Строки: разделитель 1 px снизу.
- Попап растения: центрированная панель, затемнение + блюр фона.
- Попап подтверждения: поверх попапа растения, та же панель и затемнение.
- Inline-врезки для подтверждения нет.

## Shapes

Изображения — прямоугольные, без скруглений. Кнопки, поля, статусные лейблы
и панели попапов — маленькое скругление 4 px. Пилюль, «таблеток» и больших
радиусов нет.

```yaml
rounded:
  none: 0px
  sm: 4px
```

## Components

```yaml
components:
  plant-row:
    backgroundColor: "{colors.background}"
    rounded: "{rounded.none}"
    padding: "{spacing.lg}"
  plant-photo:
    width: 144px
    height: 144px
    rounded: "{rounded.none}"
  plant-name:
    textColor: "{colors.text-primary}"
    typography: "{typography.title}"
  plant-date:
    textColor: "{colors.text-secondary}"
    typography: "{typography.caption}"
  status-label:
    rounded: "{rounded.sm}"
    typography: "{typography.status}"
    height: 24px
  status-label-overdue:
    backgroundColor: "{colors.tag-overdue-surface}"
    textColor: "{colors.tag-overdue-text}"
  status-label-today:
    backgroundColor: "{colors.tag-today-surface}"
    textColor: "{colors.tag-today-text}"
  status-label-upcoming:
    backgroundColor: "{colors.neutral-surface}"
    textColor: "{colors.text-secondary}"
  status-label-done:
    backgroundColor: "{colors.accent-surface}"
    textColor: "{colors.accent}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.sm}"
    height: 48px
    padding: "{spacing.lg}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-primary-active:
    backgroundColor: "{colors.primary-active}"
  button-secondary:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.sm}"
    height: 44px
    padding: "{spacing.lg}"
  button-text:
    textColor: "{colors.text-secondary}"
    typography: "{typography.button}"
  icon-button:
    width: 40px
    height: 40px
    textColor: "{colors.text-primary}"
    rounded: "{rounded.sm}"
  fab:
    width: 56px
    height: 56px
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
  sheet:
    backgroundColor: "{colors.surface}"
    padding: "{spacing.page}"
    rounded: "{rounded.sm}"
  input:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    height: 48px
  textarea:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
  confirm-dialog:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    padding: "{spacing.page}"
    rounded: "{rounded.sm}"
  confirm-overlay:
    backgroundColor: "{colors.overlay}"
    blur: 8px
  auth-form:
    width: 360px
    gap: "{spacing.lg}"
  auth-submit:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.sm}"
    height: 48px
  auth-switch:
    textColor: "{colors.accent}"
    typography: "{typography.label}"
  auth-note:
    textColor: "{colors.text-secondary}"
    typography: "{typography.caption}"
  calendar-day:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.sm}"
    height: 52px
  calendar-day-selected:
    backgroundColor: "{colors.surface-raised}"
    borderColor: "#4d4d4d"
  calendar-filter:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.sm}"
    height: 36px
  calendar-filter-active:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-primary}"
  calendar-event:
    textColor: "{colors.text-primary}"
    typography: "{typography.body}"
  undo-toast:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.sm}"
  interval-preset:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.sm}"
    height: 36px
  interval-preset-active:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-primary}"
  password-toggle:
    textColor: "{colors.text-secondary}"
  bulk-water:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.sm}"
    height: 48px
```

Строка растения: квадратное фото 144 px, имя, статусный лейбл, дата и действие;
разделитель — 1 px `{colors.hairline}`. Основное действие — белая кнопка
с чёрным текстом; у растения «не по сроку» — приглушённая текстовая кнопка.
Массовый полив — белая кнопка на всю ширину над списком при 2+ растениях
«пора», с количеством и общей отменой; при 0–1 скрыта.
Статусы — плоские тонированные лейблы 13 px с радиусом 4 px, без пилюль;
у «просрочено» и «сегодня» есть внутренняя обводка в тон текста.
Форма растения — центрированный попап с затемнением и размытием фона,
панелью 4 px и мягкой тенью, а не нижняя шторка. Подтверждение удаления —
отдельный попап поверх него: затемнение, размытие 8 px, панель `{colors.surface}`.
Экран входа — тот же тёмный фон: заголовок display, форма шириной до 360 px,
поля `input`, белая кнопка на всю ширину, переключатель режима акцентным
зелёным и примечание caption о локальном хранении.
Календарь — месячная сетка 7×6: день 52 px, выбранный — `{colors.surface-raised}`
с рамкой, сегодня — рамка `{colors.accent}`; прошедшие поливы — заполненные
точки, будущие — контурные; фильтры — чипы 36 px, переносятся на несколько
строк и не скроллятся горизонтально; под сеткой — строки событий с фото 40 px.
Отмена — тост снизу над FAB: `{colors.surface-raised}`, граница
`{colors.hairline}`, 4 px, кнопка «Отменить» акцентным зелёным; живёт 5 секунд.
Быстрые интервалы — чипы 36 px с активным `{colors.surface-raised}`.
Пароль по умолчанию скрыт, глаз переключает видимость, подписи
«Показать пароль» / «Скрыть пароль».

## Do's and Don'ts

**Do**

- Держи интерфейс монохромным: чёрный, белый, серый; зелёный — только акцент.
- Используй плоские строки с тонкими линиями вместо карточек и теней.
- Оставляй основное действие белым инверсным; вторичные — `#1a1a1a`.
- Скругляй только кнопки, поля и лейблы на 4 px; фото и шторку — без скруглений.
- Держи заголовок экрана слева сверху в одной точке на всех экранах.
- Держи трекинг `0.02em` для всего текста; у display — `-0.01em`.
- Показывай форму растения попапом с затемнением и блюром, а не нижней шторкой.
- Держи массовый полив только для «пора», не для всех растений списка.
- Показывай подтверждение удаления отдельным попапом с затемнением и блюром.
- Оставляй отмену доступной 5 секунд и только для последнего действия.
- Держи пароль скрытым по умолчанию; глаз — явное действие пользователя.
- Подключай Inter с кириллицей (`@fontsource/inter`, сабсеты cyrillic).
- Проверяй контраст: вторичный текст не светлее `{colors.text-secondary}`.

**Don't**

- Не добавляй светлую тему — целевая только тёмная.
- Не используй тени, градиенты, стекло и объёмные карточки.
- Не делай зелёными все кнопки — зелёный только для успеха и активных состояний.
- Не добавляй пилюли и радиусы больше 4 px.
- Не делай подтверждение удаления врезкой внутри шторки — только попап с затемнением и размытием.
- Не переноси нижние табы, ленту, профили, поиск, аватары и сетку из образца.
- Не добавляй функции вне PRD: опрыскивание, подкормку, напоминания, синхронизацию.
- Не добавляй tooltip к иконкам шторки и кнопку «Отмена» в шторку.
- Не сокращай «дней» до «дн.» и не выноси слово под поле интервала.
