import type { Plant, WateringEvent } from '../types'
import { addDaysISO, todayISO } from './date'
import { makeId } from './id'

export const LEGACY_STORAGE_KEY = 'plant-watering:v1'

const STORAGE_KEY_PREFIX = 'plant-watering:v1:'

// Exposed for tests — verifies account isolation
export function storageKeyFor(userId: string): string {
  return `${STORAGE_KEY_PREFIX}${userId}`
}

// Exposed for tests — verifies account isolation
export function historyKeyFor(userId: string): string {
  return `plant-watering:history:v1:${userId}`
}

export class StorageQuotaError extends Error {
  constructor() {
    super('Не хватает места в браузере')
    this.name = 'StorageQuotaError'
  }
}

function isPlant(value: unknown): value is Plant {
  if (typeof value !== 'object' || value === null) return false
  const plant = value as Record<string, unknown>
  return (
    typeof plant.id === 'string' &&
    typeof plant.name === 'string' &&
    typeof plant.note === 'string' &&
    (plant.photo === null || typeof plant.photo === 'string') &&
    typeof plant.intervalDays === 'number' &&
    Number.isInteger(plant.intervalDays) &&
    plant.intervalDays >= 1 &&
    typeof plant.lastWateredAt === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(plant.lastWateredAt)
  )
}

function parsePlants(raw: string | null): Plant[] | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    return parsed.filter(isPlant)
  } catch {
    return null
  }
}

function loadPlantsByKey(key: string): Plant[] | null {
  try {
    return parsePlants(window.localStorage.getItem(key))
  } catch {
    return null
  }
}

export function loadPlants(userId: string): Plant[] | null {
  return loadPlantsByKey(storageKeyFor(userId))
}

export function savePlants(userId: string, plants: Plant[]): void {
  try {
    window.localStorage.setItem(storageKeyFor(userId), JSON.stringify(plants))
  } catch {
    throw new StorageQuotaError()
  }
}

/** Демо-данные первого запуска приложения (не каждого аккаунта). */
const SEED_MARKER_KEY = 'plant-watering:seeded:v1'

function hasAlreadySeeded(): boolean {
  try {
    return !!window.localStorage.getItem(SEED_MARKER_KEY)
  } catch {
    return false
  }
}

function markSeeded(): void {
  try {
    window.localStorage.setItem(SEED_MARKER_KEY, '1')
  } catch {
    // ignore
  }
}

/** Первый вход забирает данные старого безаккаунтного формата
 * (`plant-watering:v1`), чтобы обновление не потеряло растения.
 * Демо-данные подставляются только при первом запуске приложения,
 * а не при каждом новом аккаунте.
 */
export function loadOrInitPlants(userId: string): Plant[] {
  const existing = loadPlants(userId)
  if (existing !== null) return existing

  const legacy = loadPlantsByKey(LEGACY_STORAGE_KEY)
  if (legacy !== null) {
    try {
      savePlants(userId, legacy)
      window.localStorage.removeItem(LEGACY_STORAGE_KEY)
    } catch {
      // Если места нет, данные остаются в старом ключе; ошибку покажет usePlants.
    }
    markSeeded()  // legacy-данные считаются «уже посеянными»
    return legacy
  }

  if (!hasAlreadySeeded()) {
    const seeded = seedPlants()
    markSeeded()
    try {
      savePlants(userId, seeded)
    } catch {
      // Ошибку покажет usePlants при следующем сохранении.
    }
    return seeded
  }

  // Не первый запуск — пустой список
  return []
}

function isWateringEvent(value: unknown): value is WateringEvent {
  if (typeof value !== 'object' || value === null) return false
  const event = value as Record<string, unknown>
  return (
    typeof event.id === 'string' &&
    typeof event.plantId === 'string' &&
    typeof event.wateredAt === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(event.wateredAt)
  )
}

function parseHistory(raw: string | null): WateringEvent[] | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    return parsed.filter(isWateringEvent)
  } catch {
    return null
  }
}

export function loadHistory(userId: string): WateringEvent[] | null {
  try {
    return parseHistory(window.localStorage.getItem(historyKeyFor(userId)))
  } catch {
    return null
  }
}

export function saveHistory(userId: string, events: WateringEvent[]): void {
  try {
    window.localStorage.setItem(historyKeyFor(userId), JSON.stringify(events))
  } catch {
    throw new StorageQuotaError()
  }
}

/**
 * История появляется миграцией: у существующих растений создаём одно
 * событие из lastWateredAt. Дальше события добавляются действиями «Полить».
 */
export function loadOrInitHistory(userId: string, plants: Plant[]): WateringEvent[] {
  const existing = loadHistory(userId)
  if (existing !== null) return existing

  const seeded = plants.map((plant) => ({
    id: makeId(),
    plantId: plant.id,
    wateredAt: plant.lastWateredAt,
  }))

  try {
    saveHistory(userId, seeded)
  } catch {
    // Ошибку покажет usePlants при следующем сохранении.
  }
  return seeded
}

/** Демо-данные первого запуска: 4 растения, одно из них просрочено. */
export function seedPlants(): Plant[] {
  const today = todayISO()
  return [
    {
      id: makeId(),
      name: 'Фикус',
      note: 'Восточное окно, не любит сквозняков',
      photo: null,
      intervalDays: 7,
      lastWateredAt: addDaysISO(today, -10),
    },
    {
      id: makeId(),
      name: 'Монстера',
      note: 'Протирать листья влажной тканью',
      photo: null,
      intervalDays: 10,
      lastWateredAt: addDaysISO(today, -3),
    },
    {
      id: makeId(),
      name: 'Кактус',
      note: 'Южный подоконник, поливать редко',
      photo: null,
      intervalDays: 14,
      lastWateredAt: addDaysISO(today, -14),
    },
    {
      id: makeId(),
      name: 'Спатифиллум',
      note: 'Любит мягкую воду',
      photo: null,
      intervalDays: 5,
      lastWateredAt: addDaysISO(today, -2),
    },
  ]
}
