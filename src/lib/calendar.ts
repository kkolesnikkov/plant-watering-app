import type { Plant, WateringEvent } from '../types'
import { addDaysISO, parseISO, toISO } from './date'
import { nextWateringDate } from './schedule'

export type CalendarEvent = {
  id: string
  plantId: string
  date: string
  kind: 'done' | 'planned'
}

export const WEEKDAY_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
export const WEEKDAY_FULL = [
  'воскресенье',
  'понедельник',
  'вторник',
  'среда',
  'четверг',
  'пятница',
  'суббота',
]

const MONTH_NAMES = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
]

const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
]

export function monthTitle(month: Date): string {
  return `${MONTH_NAMES[month.getMonth()]} ${month.getFullYear()}`
}

export function monthKey(month: Date): string {
  return `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`
}

export function buildMonthGrid(month: Date): string[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const offset = (first.getDay() + 6) % 7
  const start = new Date(first)
  start.setDate(first.getDate() - offset)

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)
    return toISO(date)
  })
}

export function formatSelectedDate(iso: string): string {
  const date = parseISO(iso)
  return `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]}, ${WEEKDAY_FULL[date.getDay()]}`
}

/**
 * Прошедшие события берём из истории, будущие — прогнозируем от последнего
 * полива с шагом intervalDays. Просроченные даты не показываем как будущие:
 * начинаем с ближайшей даты >= today.
 */
export function getCalendarEvents(
  plants: Plant[],
  history: WateringEvent[],
  startISO: string,
  endISO: string,
  today: string,
): CalendarEvent[] {
  const plantIds = new Set(plants.map((plant) => plant.id))
  const result: CalendarEvent[] = []
  const seen = new Set<string>()

  for (const event of history) {
    if (!plantIds.has(event.plantId)) continue
    if (event.wateredAt < startISO || event.wateredAt > endISO) continue
    const key = `${event.plantId}:${event.wateredAt}:done`
    if (seen.has(key)) continue
    seen.add(key)
    result.push({
      id: event.id,
      plantId: event.plantId,
      date: event.wateredAt,
      kind: 'done',
    })
  }

  for (const plant of plants) {
    let date = nextWateringDate(plant)
    let guard = 0

    while (date < today && guard < 5000) {
      date = addDaysISO(date, plant.intervalDays)
      guard += 1
    }

    while (date <= endISO && guard < 5000) {
      if (date >= startISO) {
        result.push({
          id: `${plant.id}:${date}`,
          plantId: plant.id,
          date,
          kind: 'planned',
        })
      }
      date = addDaysISO(date, plant.intervalDays)
      guard += 1
    }
  }

  return result
}
