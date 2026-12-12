import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  seedPlants,
  StorageQuotaError,
  loadOrInitPlants,
  loadOrInitHistory,
  loadPlants,
  savePlants,
} from './storage'
import { storageKeyFor, historyKeyFor } from './storage'
import { makeId } from './id'
import type { Plant } from '../types'

describe('seedPlants', () => {
  it('возвращает ровно 4 растения', () => {
    const plants = seedPlants()
    expect(plants).toHaveLength(4)
  })

  it('все растения имеют уникальные id', () => {
    const plants = seedPlants()
    const ids = plants.map((p) => p.id)
    expect(new Set(ids).size).toBe(4)
  })

  it('все растения имеют name и note', () => {
    const plants = seedPlants()
    for (const plant of plants) {
      expect(plant.name).toMatch(/\S/)
      expect(plant.note).toMatch(/\S/)
      expect(typeof plant.note).toBe('string')
    }
  })

  it('все интервалы — целые числа ≥ 1', () => {
    const plants = seedPlants()
    for (const plant of plants) {
      expect(Number.isInteger(plant.intervalDays)).toBe(true)
      expect(plant.intervalDays).toBeGreaterThanOrEqual(1)
      expect(plant.intervalDays).toBeLessThanOrEqual(90)
    }
  })

  it('все даты в формате YYYY-MM-DD', () => {
    const plants = seedPlants()
    const isoRe = /^\d{4}-\d{2}-\d{2}$/
    for (const plant of plants) {
      expect(plant.lastWateredAt).toMatch(isoRe)
    }
  })

  it('photo равен null по умолчанию', () => {
    const plants = seedPlants()
    for (const plant of plants) {
      expect(plant.photo).toBeNull()
    }
  })

  it('семя-данные содержат известные имена', () => {
    const plants = seedPlants()
    const names = plants.map((p) => p.name)
    expect(names).toContain('Фикус')
    expect(names).toContain('Монстера')
    expect(names).toContain('Кактус')
    expect(names).toContain('Спатифиллум')
  })
})

describe('loadPlants / savePlants', () => {
  let userId: string

  beforeEach(() => {
    window.localStorage.clear()
    userId = makeId()
  })

  afterEach(() => {
    window.localStorage.clear()
  })

  it('loadPlants возвращает null для пустого хранилища', () => {
    expect(loadPlants(userId)).toBeNull()
  })

  it('savePlants и loadPlants round-trip', () => {
    const plant: Plant = {
      id: makeId(),
      name: 'Тест',
      note: 'Примечание',
      photo: null,
      intervalDays: 7,
      lastWateredAt: '2026-12-10',
    }
    savePlants(userId, [plant])
    const loaded = loadPlants(userId)
    expect(loaded).not.toBeNull()
    expect(loaded!.length).toBe(1)
    expect(loaded![0].name).toBe('Тест')
  })

  it('хранилище изолировано по userId', () => {
    const otherUserId = makeId()
    savePlants(userId, [{
      id: makeId(),
      name: 'Моё',
      note: '',
      photo: null,
      intervalDays: 7,
      lastWateredAt: '2026-01-01',
    }])
    expect(loadPlants(otherUserId)).toBeNull()
  })
})

describe('loadOrInitPlants — миграция и seed', () => {
  let userId: string

  beforeEach(() => {
    window.localStorage.clear()
    userId = makeId()
  })

  afterEach(() => {
    window.localStorage.clear()
  })

  it('без данных возвращает seed-растения', () => {
    const plants = loadOrInitPlants(userId)
    expect(plants).toHaveLength(4)
    expect(plants[0].name).toBe('Фикус')
  })

  it('legacy-ключ без аккаунта мигрируется', () => {
    // Записать данные в legacy-ключ
    const legacyKey = 'plant-watering:v1'
    const legacyPlant: Plant = {
      id: makeId(),
      name: 'Legacy',
      note: 'Данные без аккаунта',
      photo: null,
      intervalDays: 5,
      lastWateredAt: '2026-01-01',
    }
    window.localStorage.setItem(legacyKey, JSON.stringify([legacyPlant]))

    // Первый loadOrInitPlants должен забрать legacy
    const plants = loadOrInitPlants(userId)
    expect(plants).toHaveLength(1)
    expect(plants![0].name).toBe('Legacy')

    // Legacy-ключ должен быть удалён
    expect(window.localStorage.getItem(legacyKey)).toBeNull()

    // Данные теперь в user-scoped ключе
    const scopedData = loadPlants(userId)
    expect(scopedData).not.toBeNull()
    expect(scopedData!.length).toBe(1)
  })
})

describe('loadOrInitHistory — миграция из растений', () => {
  let userId: string
  let plantIds: string[]

  beforeEach(() => {
    window.localStorage.clear()
    userId = makeId()
    plantIds = [makeId(), makeId()]
  })

  afterEach(() => {
    window.localStorage.clear()
  })

  it('создаёт событие для каждого растения из lastWateredAt', () => {
    const plants = plantIds.map((id, i) => ({
      id,
      name: `Plant ${i}`,
      note: '',
      photo: null,
      intervalDays: 7,
      lastWateredAt: '2026-01-0' + (i + 1),
    })) as Plant[]

    const events = loadOrInitHistory(userId, plants)
    expect(events).toHaveLength(2)
    expect(events![0].plantId).toBe(plantIds[0])
    expect(events![1].plantId).toBe(plantIds[1])
  })

  it('история изолирована по userId', () => {
    const plants = [{
      id: makeId(),
      name: 'Test',
      note: '',
      photo: null,
      intervalDays: 7,
      lastWateredAt: '2026-01-01',
    }] as Plant[]

    loadOrInitHistory(userId, plants)
    const otherUserId = makeId()
    const otherPlants = [{
      id: makeId(),
      name: 'Other',
      note: '',
      photo: null,
      intervalDays: 7,
      lastWateredAt: '2026-02-01',
    }] as Plant[]

    const otherHistory = loadOrInitHistory(otherUserId, otherPlants)
    expect(otherHistory).toHaveLength(1)
    expect(otherHistory![0].plantId).toBe(otherPlants[0].id)
  })
})
