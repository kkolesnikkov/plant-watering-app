---
version: alpha
name: Полив
description: "Мобильный трекер полива комнатных растений на Carbon. Светлая тема, зелёный акцент, прямоугольная геометрия, спокойный утилитарный характер."
---

# Полив — DESIGN.md

## Overview

«Полив» — личный трекер полива до 10 комнатных растений. Один экран со списком
карточек и нижняя шторка для создания и редактирования растения. Ощущение:
спокойное, практичное, «садовое», без декоративности и лишних движений.

- Аудитория: один человек, телефон в руке рядом с горшком.
- Тема только светлая, тёмная не предусмотрена.
- Компоненты — `@carbon/react`; каркас экрана, карточка и шторка остаются кастомными.
- Состав компонентов ограничен PRD v1. Chips, чекбоксы, тултипы, календарь,
  история и уведомления в дизайн-систему не входят.

## Colors

Палитра строится на светло-зелёно-сером фоне, белой поверхности и одном зелёном
акценте. Вторичный текст затемнён до `#5f6f65`, чтобы проходить WCAG AA на фоне,
на белом и на приглушённых поверхностях (4.84–5.32:1).

- **Primary (#2f7d4f):** единственный акцент — главные кнопки, фокус, иконки, ссылки.
- **Surface (#ffffff):** карточки, шторка, поля.
- **Background (#f4f6f2):** фон экрана.
- **Text primary (#1d2a22):** основной текст (13.7:1 на фоне).
- **Text secondary (#5f6f65):** даты, подписи, подсказки.
- **Error (#da1e28):** ошибки полей; **Error surface (#fff1ef)** — блок подтверждения.
- **Статусы — собственная палитра, не цвета Carbon:**
  red-карточка — просрочено, янтарная — полить сегодня, зелёно-серая — через N дней,
  зелёная — «Всё полито». Все пары текст/фон проходят AA (5.8:1 и выше).

```yaml
colors:
  background: "#f4f6f2"
  surface: "#ffffff"
  text-primary: "#1d2a22"
  text-secondary: "#5f6f65"
  border-subtle: "#e3e8e2"
  border-strong: "#d3ded6"
  field-border: "#8d8d8d"
  primary: "#2f7d4f"
  primary-hover: "#26663f"
  primary-active: "#1f5533"
  on-primary: "#ffffff"
  focus: "#2f7d4f"
  field: "#f4f4f4"
  placeholder: "#e9f0e9"
  button-muted: "#f6f8f5"
  button-muted-hover: "#edf2ee"
  button-muted-active: "#e3eae5"
  overdue-border: "#f0d2cd"
  today-border: "#eddbc0"
  tag-overdue-background: "#fdecea"
  tag-overdue-text: "#8f2f25"
  tag-today-background: "#fdf1d6"
  tag-today-text: "#6b4a12"
  tag-upcoming-background: "#eef2ee"
  tag-upcoming-text: "#4a5d52"
  tag-done-background: "#e4efe7"
  tag-done-text: "#26663f"
  error: "#da1e28"
  error-surface: "#fdecea"
  error-border: "#e8b4ac"
  error-text: "#8f2f25"
  overlay: "rgba(18, 30, 23, 0.42)"
```

## Typography

Единственное семейство — **IBM Plex Sans** (поставляется Carbon, грузится с CDN IBM);
фолбэк — системный sans-serif. Заголовки плотные, основной текст спокойный.

```yaml
typography:
  display:
    fontFamily: IBM Plex Sans
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.02em
  heading:
    fontFamily: IBM Plex Sans
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.3
  title:
    fontFamily: IBM Plex Sans
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: IBM Plex Sans
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: IBM Plex Sans
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1.3
  caption:
    fontFamily: IBM Plex Sans
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.3
  button:
    fontFamily: IBM Plex Sans
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.29
    letterSpacing: 0.16px
  tag:
    fontFamily: IBM Plex Sans
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.2
  input:
    fontFamily: IBM Plex Sans
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
```

> Поля ввода используют `fontSize: 16px` на мобильных устройствах, чтобы iOS
> Safari не приближал страницу при фокусе. iOS Safari автоматически масштабирует
> страницу, если `font-size` элемента `<input>` или `<textarea>` меньше 16px.

## Layout

Мобильная колонка до **480 px**, на десктопе центрируется. Внешние отступы
экрана — 16 px, верхний — 24 px, нижний запас — 96 px под плавающую кнопку «+».
Карточки в один столбец с шагом 12 px, внутри карточки — 12 px. Шторка прижата
к низу, поля в ней — по 16 px, нижний отступ — 24 px.

Шкала отступов строго 4/8/12/16/24/32. Промежуточных значений 10/14/20/36 нет.
Тач-цели не меньше 44 px.

```yaml
spacing:
  none: 0px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  "2xl": 32px
  page: 16px
  safe-bottom: 96px
  content-max: 480px
```

## Elevation & Depth

Глубина тональная, не «стеклянная»: белая карточка на светло-зелёном фоне,
тонкая граница и мягкая тень. Тяжёлые тени, градиенты и стекло запрещены.

- Карточка: граница 1 px `{colors.border-subtle}`, тень `0 1px 2px rgba(22, 44, 32, 0.05)`.
- Просроченная карточка: граница `{colors.overdue-border}`; «сегодня» — `{colors.today-border}`.
- Кнопка «+»: тень `0 8px 20px rgba(20, 50, 32, 0.28)`.
- Шторка: тень `0 -10px 30px rgba(10, 25, 16, 0.18)`, фон затемняется `{colors.overlay}`.
- Иерархия также задаётся цветом статуса, а не только тенью.

## Shapes

Геометрия строго прямоугольная: все углы 0 px — карточки, фотографии, превью,
кнопки, теги, поля, «+», блок подтверждения и сама шторка. Исключений нет:
пилюли, «таблетки» и скруглённые панели не используются.

```yaml
rounded:
  none: 0px
```

## Components

```yaml
components:
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.none}"
    padding: "{spacing.md}"
  card-photo:
    width: 72px
    height: 72px
    backgroundColor: "{colors.placeholder}"
    rounded: "{rounded.none}"
  plant-name:
    textColor: "{colors.text-primary}"
    typography: "{typography.title}"
  plant-date:
    textColor: "{colors.text-secondary}"
    typography: "{typography.caption}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    height: 40px
    padding: "{spacing.lg}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-primary-active:
    backgroundColor: "{colors.primary-active}"
  button-card:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    height: 44px
    padding: "{spacing.lg}"
  button-muted:
    backgroundColor: "{colors.button-muted}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    height: 44px
    padding: "{spacing.lg}"
  button-muted-hover:
    backgroundColor: "{colors.button-muted-hover}"
  icon-button:
    width: 48px
    height: 48px
    textColor: "{colors.primary}"
    rounded: "{rounded.none}"
  fab:
    width: 56px
    height: 56px
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.none}"
  tag:
    typography: "{typography.tag}"
    rounded: "{rounded.none}"
    height: 24px
  tag-overdue:
    backgroundColor: "{colors.tag-overdue-background}"
    textColor: "{colors.tag-overdue-text}"
  tag-today:
    backgroundColor: "{colors.tag-today-background}"
    textColor: "{colors.tag-today-text}"
  tag-upcoming:
    backgroundColor: "{colors.tag-upcoming-background}"
    textColor: "{colors.tag-upcoming-text}"
  tag-done:
    backgroundColor: "{colors.tag-done-background}"
    textColor: "{colors.tag-done-text}"
  sheet:
    backgroundColor: "{colors.surface}"
    padding: "{spacing.lg}"
    rounded: "{rounded.none}"
  input:
    backgroundColor: "{colors.field}"
    textColor: "{colors.text-primary}"
    typography: "{typography.input}"
    rounded: "{rounded.none}"
    height: 48px
  textarea:
    backgroundColor: "{colors.field}"
    textColor: "{colors.text-primary}"
    typography: "{typography.input}"
    rounded: "{rounded.none}"
  confirm-delete:
    backgroundColor: "{colors.error-surface}"
    textColor: "{colors.error-text}"
    padding: "{spacing.md}"
    rounded: "{rounded.none}"
```

Поля Carbon: подпись над полем, фон `{colors.field}`, нижняя граница
`{colors.field-border}`; в фокусе — рамка `{colors.focus}`. Текст внутри полей —
`fontSize: 16px`, `lineHeight: 1.5`, высота поля — 48 px. Кнопка «Полить»
у растения «не по сроку» — приглушённая (`button-muted`), но остаётся
нажимаемой. Дата в карточке — `caption`, под статусом, с днём недели.

Подтверждение удаления — отдельная контрастная врезка на белой шторке:
фон `{colors.error-surface}`, граница 1 px `{colors.error-border}`,
отступ 8 px внутри шторки (24 px от края экрана), мягкая тень
`0 1px 2px rgba(143, 47, 37, 0.08)`. Оно не сливается с поверхностью шторки.

## Do's and Don'ts

**Do**

- Используй один зелёный акцент `{colors.primary}` для главного действия и фокуса.
- Держи все углы прямыми (`rounded.none`) — без исключений.
- Пользуйся только шкалой отступов 4/8/12/16/24/32.
- Оставляй тач-цели ≥ 44 px, иконки в шторке — 48 px, «+» — 56 px.
- Показывай статус тегом нашей палитры: `tag-overdue`, `tag-today`, `tag-upcoming`,
  «Всё полито» — `tag-done`.
- Делай подтверждение удаления отдельной врезкой с отступом от краёв шторки
  и контрастным фоном `{colors.error-surface}`.
- Показывай дату с днём недели отдельной строкой под статусом.
- Пиши слово у интервала полностью: «1 день», «3 дня», «7 дней».
- Проверяй контраст по WCAG AA: 4.5:1 для обычного текста.

**Don't**

- Не добавляй скругления, пилюли и «таблетки» — нигде.
- Не используй цвета Carbon `Tag` (red/blue/gray) — только нашу статусную палитру.
- Не добавляй tooltip к иконкам удаления и закрытия в шторке.
- Не добавляй кнопку «Отмена» в шторку: закрытие — крестик, фон или Esc.
- Не сокращай «дней» до «дн.» и не выноси слово под поле.
- Не показывай заметку в карточке списка — только в шторке.
- Не разрешай ручной ресайз заметки: поле растёт под текст.
- Не добавляй функции вне PRD v1: опрыскивание, историю, напоминания, календарь, справочник.
- Не используй анимации, градиенты, тёмную тему и второй акцентный цвет.
