import { describe, it, expect } from 'vitest'
import {
  buildMonthGrid,
  monthKey,
  monthTitle,
  formatSelectedDate,
  getCalendarEvents,
} from './calendar'
import type { Plant, WateringEvent } from '../types'
import { makeId } from './id'

describe('monthKey', () => {
  it('форматирует YYYY-MM без ведущего нуля в месяце', () => {
    const jan = new Date(2026, 0, 15)
    expect(monthKey(jan)).toBe('2026-01')
  })

  it('декабрь', () => {
    const dec = new Date(2026, 11, 25)
    expect(monthKey(dec)).toBe('2026-12')
  })

  it('год меняется', () => {
    const jan = new Date(2027, 0, 1)
    expect(monthKey(jan)).toBe('2027-01')
  })
})

describe('monthTitle', () => {
  it('возвращает "Июнь 2026"', () => {
    const date = new Date(2026, 5, 1)
    expect(monthTitle(date)).toBe('Июнь 2026')
  })

  it('год при этом важен', () => {
    const date = new Date(2025, 11, 1)
    expect(monthTitle(date)).toBe('Декабрь 2025')
  })
})

describe('formatSelectedDate', () => {
  it('17 декабря, суббота', () => {
    // 2026-12-19 — это суббота
    expect(formatSelectedDate('2026-12-19')).toBe('19 декабря, суббота')
  })

  it('1 января, четверг', () => {
    expect(formatSelectedDate('2026-01-01')).toBe('1 января, четверг')
  })

  it('29 февраля високосного', () => {
    expect(formatSelectedDate('2024-02-29')).toBe('29 февраля, четверг')
  })
})

describe('buildMonthGrid', () => {
  it('возвращает ровно 42 даты (6 недель)', () => {
    const grid = buildMonthGrid(new Date(2026, 5, 1))
    expect(grid).toHaveLength(42)
  })

  it('все даты в формате YYYY-MM-DD', () => {
    const grid = buildMonthGrid(new Date(2026, 5, 1))
    const isoRe = /^\d{4}-\d{2}-\d{2}$/
    for (const date of grid) {
      expect(date).toMatch(isoRe)
    }
  })

  it('июнь 2026 начинается с понедельника 1 июня', () => {
    // 1 июня 2026 — понедельник, offset = 0
    const grid = buildMonthGrid(new Date(2026, 5, 1))
    // Первое число месяца — индекс 0
    expect(grid[0]).toBe('2026-06-01')
    // Последнее число месяца — индекс 29 (30 дней в июне)
    expect(grid[29]).toBe('2026-06-30')
  })

  it('июль 2026 начинается со среды (offset = 2)', () => {
    // 1 июля 2026 — среда, getDay=3, offset=(3+6)%7=2
    const grid = buildMonthGrid(new Date(2026, 6, 1))
    // Первое число месяца — индекс 2 (1 день пустой — вторник)
    expect(grid[2]).toBe('2026-07-01')
    // Первое число предыдущего месяца (29 июня) — индекс 0
    expect(grid[0]).toBe('2026-06-29')
  })

  it('март 2026 — 31 день, последний индекс 30', () => {
    const grid = buildMonthGrid(new Date(2026, 2, 1))
    // 1 марта 2026 — воскресенье, getDay=0, offset=(0+6)%7=6
    expect(grid[6]).toBe('2026-03-01')
    // 31 марта — индекс 36
    expect(grid[36]).toBe('2026-03-31')
  })

  it('дат-внутри сетки нет повторов', () => {
    const grid = buildMonthGrid(new Date(2026, 5, 1))
    const unique = new Set(grid)
    expect(unique.size).toBe(grid.length)
  })
})

describe('getCalendarEvents', () => {
  function makePlant(id: string, intervalDays: number, lastWateredAt: string): Plant {
    return {
      id,
      name: 'Test Plant',
      note: '',
      photo: null,
      intervalDays,
      lastWateredAt,
    }
  }

  function makeEvent(id: string, plantId: string, wateredAt: string): WateringEvent {
    return {
      id,
      plantId,
      wateredAt,
    }
  }

  it('пустые списки → пустой результат', () => {
    const events = getCalendarEvents([], [], '2026-01-01', '2026-01-31', '2026-01-15')
    expect(events).toHaveLength(0)
  })

  it('история: событие внутри диапазона включено', () => {
    const plant = makePlant('p1', 7, '2026-01-01')
    const history = [makeEvent('e1', 'p1', '2026-01-10')]
    const events = getCalendarEvents([plant], history, '2026-01-01', '2026-01-31', '2026-01-15')
    const doneEvents = events.filter((e) => e.kind === 'done')
    expect(doneEvents).toHaveLength(1)
    expect(doneEvents[0].plantId).toBe('p1')
    expect(doneEvents[0].date).toBe('2026-01-10')
  })

  it('история: событие вне диапазона исключено', () => {
    const plant = makePlant('p1', 7, '2026-01-01')
    const history = [makeEvent('e1', 'p1', '2025-12-25')]
    const events = getCalendarEvents([plant], history, '2026-01-01', '2026-01-31', '2026-01-15')
    const doneEvents = events.filter((e) => e.kind === 'done')
    expect(doneEvents).toHaveLength(0)
  })

  it('прогноз: событие внутри диапазона включено', () => {
    const plant = makePlant('p1', 7, '2026-01-01')
    // nextWatering = 2026-01-08 (overdue, skipped), 2026-01-15, 2026-01-22, 2026-01-29
    const events = getCalendarEvents([plant], [], '2026-01-01', '2026-01-31', '2026-01-15')
    const plannedEvents = events.filter((e) => e.kind === 'planned')
    expect(plannedEvents.length).toBeGreaterThanOrEqual(2)
  })

  it('прогноз: просроченные даты не включены (начинаем с today)', () => {
    const plant = makePlant('p1', 7, '2026-01-01')
    // nextWatering = 2026-01-08 (overdue relative to today=01-15)
    const events = getCalendarEvents([plant], [], '2026-01-01', '2026-01-31', '2026-01-15')
    const plannedDates = events.filter((e) => e.kind === 'planned').map((e) => e.date)
    // Не должно быть 2026-01-08
    expect(plannedDates).not.toContain('2026-01-08')
  })

  it('пропускает события для несуществующих растений', () => {
    const plant = makePlant('p1', 7, '2026-01-01')
    const history = [makeEvent('e1', 'p999', '2026-01-10')]
    const events = getCalendarEvents([plant], history, '2026-01-01', '2026-01-31', '2026-01-15')
    const doneEvents = events.filter((e) => e.kind === 'done')
    expect(doneEvents).toHaveLength(0)
  })

  it('дубли событий в истории не дублируются', () => {
    const plant = makePlant('p1', 7, '2026-01-01')
    const history = [
      makeEvent('e1', 'p1', '2026-01-10'),
      makeEvent('e2', 'p1', '2026-01-10'), // дубликат по plantId+date
    ]
    const events = getCalendarEvents([plant], history, '2026-01-01', '2026-01-31', '2026-01-15')
    const doneEvents = events.filter((e) => e.kind === 'done')
    expect(doneEvents).toHaveLength(1)
  })

  it('несколько растений → события всех', () => {
    const p1 = makePlant('p1', 7, '2026-01-01')
    const p2 = makePlant('p2', 10, '2026-01-05')
    const events = getCalendarEvents([p1, p2], [], '2026-01-01', '2026-01-31', '2026-01-15')
    expect(events.length).toBeGreaterThan(0)
    const p1Events = events.filter((e) => e.plantId === 'p1')
    const p2Events = events.filter((e) => e.plantId === 'p2')
    expect(p1Events.length).toBeGreaterThan(0)
    expect(p2Events.length).toBeGreaterThan(0)
  })

  it('обрезает диапазон endISO — события после него не включены', () => {
    const plant = makePlant('p1', 5, '2026-01-01')
    const events = getCalendarEvents([plant], [], '2026-01-01', '2026-01-10', '2026-01-05')
    const allDates = events.map((e) => e.date)
    for (const date of allDates) {
      expect(date <= '2026-01-10').toBe(true)
    }
  })
})
