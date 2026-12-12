import { describe, it, expect } from 'vitest'
import { getStatus, sortByUrgency, dueCount } from './schedule'

describe('getStatus', () => {
  it('просрочено (просрочка > 5 дней)', () => {
    const plant = { lastWateredAt: '2025-01-01', intervalDays: 7 }
    const status = getStatus(plant, '2025-01-10')
    expect(status.kind).toBe('overdue')
    expect(status.daysUntil).toBeLessThan(0)
    expect(status.label).toContain('Просрочено')
  })

  it('сегодня нужно полить', () => {
    const today = '2026-06-15'
    const plant = { lastWateredAt: '2026-06-08', intervalDays: 7 }
    const status = getStatus(plant, today)
    expect(status.kind).toBe('today')
    expect(status.daysUntil).toBe(0)
  })

  it('скоро нужно полить', () => {
    const plant = { lastWateredAt: '2026-01-01', intervalDays: 14 }
    const status = getStatus(plant, '2026-01-08')
    expect(status.kind).toBe('upcoming')
    expect(status.daysUntil).toBe(7)
    expect(status.label).toContain('Через 7 дней')
  })

  it('уже наступил следующий день после полива', () => {
    const today = '2026-01-10'
    const plant = { lastWateredAt: '2026-01-09', intervalDays: 7 }
    const status = getStatus(plant, today)
    expect(status.kind).toBe('upcoming')
    expect(status.daysUntil).toBe(6)
  })
})

describe('sortByUrgency', () => {
  it('сортирует от просроченных к будущим', () => {
    const plants = [
      { id: 'c', name: 'Cactus', lastWateredAt: '2026-01-01', intervalDays: 7, note: '', photo: null },
      { id: 'a', name: 'Aloe', lastWateredAt: '2025-12-01', intervalDays: 14, note: '', photo: null },
      { id: 'b', name: 'Bamboo', lastWateredAt: '2026-01-10', intervalDays: 14, note: '', photo: null },
    ] as const
    const sorted = sortByUrgency(plants as any, '2026-01-12')
    // Aloe просрочен больше всех → первый
    expect(sorted[0].name).toBe('Aloe')
  })

  it('при равных днях сортирует по имени', () => {
    const plants = [
      { id: 'b', name: 'Banana', lastWateredAt: '2026-01-05', intervalDays: 7, note: '', photo: null },
      { id: 'a', name: 'Apple', lastWateredAt: '2026-01-05', intervalDays: 7, note: '', photo: null },
    ] as const
    const sorted = sortByUrgency(plants as any, '2026-01-12')
    expect(sorted[0].name).toBe('Apple')
  })
})

describe('dueCount', () => {
  it('считает просроченные + сегодняшние', () => {
    const plants = [
      { id: '1', lastWateredAt: '2025-01-01', intervalDays: 7, name: '', note: '', photo: null },
      { id: '2', lastWateredAt: '2026-01-05', intervalDays: 7, name: '', note: '', photo: null },
      { id: '3', lastWateredAt: '2026-01-10', intervalDays: 14, name: '', note: '', photo: null },
    ] as const
    const count = dueCount(plants as any, '2026-01-12')
    // plant 1: overdue (days <= 0), plant 2: overdue, plant 3: upcoming
    expect(count).toBe(2)
  })

  it('пустой список', () => {
    expect(dueCount([], '2026-01-12')).toBe(0)
  })

  it('все растения просрочены', () => {
    const plants = [
      { id: '1', lastWateredAt: '2025-01-01', intervalDays: 1, name: '', note: '', photo: null },
      { id: '2', lastWateredAt: '2025-06-01', intervalDays: 1, name: '', note: '', photo: null },
    ] as const
    expect(dueCount(plants as any, '2026-01-12')).toBe(2)
  })
})
