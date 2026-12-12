import type { Plant } from '../types'
import { addDaysISO, daysBetween, pluralDays, todayISO } from './date'

export type PlantStatus = {
  kind: 'overdue' | 'today' | 'upcoming'
  daysUntil: number
  label: string
}

export function nextWateringDate(plant: Pick<Plant, 'lastWateredAt' | 'intervalDays'>): string {
  return addDaysISO(plant.lastWateredAt, plant.intervalDays)
}

/** Отрицательное число — просрочка в днях, 0 — поливать сегодня. */
export function daysLeft(
  plant: Pick<Plant, 'lastWateredAt' | 'intervalDays'>,
  today: string = todayISO(),
): number {
  return daysBetween(today, nextWateringDate(plant))
}

export function getStatus(
  plant: Pick<Plant, 'lastWateredAt' | 'intervalDays'>,
  today: string = todayISO(),
): PlantStatus {
  const daysUntil = daysLeft(plant, today)
  if (daysUntil < 0) {
    const overdue = -daysUntil
    return {
      kind: 'overdue',
      daysUntil,
      label: `Просрочено на ${overdue} ${pluralDays(overdue)}`,
    }
  }
  if (daysUntil === 0) {
    return { kind: 'today', daysUntil, label: 'Полить сегодня' }
  }
  return { kind: 'upcoming', daysUntil, label: `Через ${daysUntil} ${pluralDays(daysUntil)}` }
}

export function sortByUrgency(plants: Plant[], today: string = todayISO()): Plant[] {
  return [...plants].sort((a, b) => {
    const diff = daysLeft(a, today) - daysLeft(b, today)
    return diff !== 0 ? diff : a.name.localeCompare(b.name, 'ru')
  })
}

export function dueCount(plants: Plant[], today: string = todayISO()): number {
  return plants.filter((plant) => daysLeft(plant, today) <= 0).length
}
