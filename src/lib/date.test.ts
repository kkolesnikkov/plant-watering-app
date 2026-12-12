import { describe, it, expect } from 'vitest'
import {
  pluralDays,
  daysBetween,
  addDaysISO,
  formatDayWithWeekday,
  todayISO,
} from '../lib/date'

describe('pluralDays', () => {
  it('1 день', () => expect(pluralDays(1)).toBe('день'))
  it('2 дня', () => expect(pluralDays(2)).toBe('дня'))
  it('4 дня', () => expect(pluralDays(4)).toBe('дня'))
  it('5 дней', () => expect(pluralDays(5)).toBe('дней'))
  it('11 дней (исключение)', () => expect(pluralDays(11)).toBe('дней'))
  it('21 день', () => expect(pluralDays(21)).toBe('день'))
  it('101 день', () => expect(pluralDays(101)).toBe('день'))
  it('0 дней', () => expect(pluralDays(0)).toBe('дней'))
  it('100 дней', () => expect(pluralDays(100)).toBe('дней'))
  it('111 дней', () => expect(pluralDays(111)).toBe('дней'))
})

describe('daysBetween', () => {
  it('одинаковые даты', () => expect(daysBetween('2026-01-01', '2026-01-01')).toBe(0))
  it('будущая дата', () => expect(daysBetween('2026-01-01', '2026-01-10')).toBe(9))
  it('прошедшая дата', () => expect(daysBetween('2026-01-10', '2026-01-01')).toBe(-9))
  it('через месяц', () => expect(daysBetween('2026-01-01', '2026-02-01')).toBe(31))
})

describe('addDaysISO', () => {
  it('добавить 7 дней', () => expect(addDaysISO('2026-01-01', 7)).toBe('2026-01-08'))
  it('вычесть 3 дня', () => expect(addDaysISO('2026-01-01', -3)).toBe('2025-12-29'))
  it('переход месяца', () => expect(addDaysISO('2026-01-25', 10)).toBe('2026-02-04'))
})

describe('formatDayWithWeekday', () => {
  it('форматирует дату с днём недели', () => {
    // 2025-12-13 — это суббота → 'сб'
    expect(formatDayWithWeekday('2025-12-13')).toBe('13 дек, сб')
  })
  it('другая дата', () => {
    // 2026-06-15 — это понедельник → 'пн'
    expect(formatDayWithWeekday('2026-06-15')).toBe('15 июн, пн')
  })
})

describe('todayISO', () => {
  it('возвращает строку YYYY-MM-DD', () => {
    const result = todayISO()
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
