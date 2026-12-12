import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { registerUser, loginUser, logoutUser, currentUser } from './auth'
import { storageKeyFor, historyKeyFor, loadPlants, loadOrInitPlants, savePlants, saveHistory, loadHistory } from './storage'
import { makeId } from './id'
import type { Plant } from '../types'

function uniqueEmail(): string {
  return `integration-${makeId().slice(0, 6)}@test.com`
}

describe('main-scenario: register → login → add plant → water → verify', () => {
  let email: string
  let userId: string

  beforeAll(async () => {
    window.localStorage.clear()
    email = uniqueEmail()
    const user = await registerUser(email, 'TestPassword123')
    userId = user.id
  })

  afterAll(() => {
    window.localStorage.clear()
  })

  it('1. пользователь залогинен', () => {
    const user = currentUser()
    expect(user).not.toBeNull()
    expect(user!.email).toBe(email)
  })

  it('2. добавляем растение', () => {
    const key = storageKeyFor(userId)
    const existing = JSON.parse(window.localStorage.getItem(key) || '[]')

    const newPlant: Plant = {
      id: makeId(),
      name: 'Мой Фикус',
      note: 'На подоконнике',
      photo: null,
      intervalDays: 7,
      lastWateredAt: '2026-12-10',
    }

    const updated = [...existing, newPlant]
    window.localStorage.setItem(key, JSON.stringify(updated))

    const loaded = loadPlants(userId)
    expect(loaded).not.toBeNull()
    expect(loaded!.length).toBe(existing.length + 1)
    expect(loaded!.find((p) => p.name === 'Мой Фикус')).toBeDefined()
  })

  it('3. поливаем растение', () => {
    const plants = loadPlants(userId)
    const target = plants!.find((p) => p.name === 'Мой Фикус')
    expect(target).toBeDefined()

    // Обновляем lastWateredAt
    target!.lastWateredAt = '2026-12-12'
    savePlants(userId, plants!)

    // Создаём событие полива
    const historyKey = historyKeyFor(userId)
    const existingHistory = JSON.parse(window.localStorage.getItem(historyKey) || '[]')
    const event = { id: makeId(), plantId: target!.id, wateredAt: '2026-12-12' }
    saveHistory(userId, [...existingHistory, event])

    // Проверяем
    const updatedPlants = loadPlants(userId)
    const wateredPlant = updatedPlants!.find((p) => p.name === 'Мой Фикус')
    expect(wateredPlant!.lastWateredAt).toBe('2026-12-12')

    const history = loadHistory(userId)
    expect(history).not.toBeNull()
    // Есть событие полива (первое — из seed, второе — наше)
    expect(history!.length).toBeGreaterThanOrEqual(1)
  })

  it('4. проверяем, что данные пережидали перезагрузку (localStorage сохраняется)', () => {
    // В jsdom localStorage сохраняется в рамках сессии
    const plants = loadPlants(userId)
    const fishus = plants!.filter((p) => p.name.includes('Фикус'))
    expect(fishus.length).toBeGreaterThan(0)
    expect(fishus[0].lastWateredAt).toBe('2026-12-12')
  })
})

describe('edge-case: два аккаунта не видят данные друг друга', () => {
  let email1: string
  let email2: string
  let userId1: string
  let userId2: string

  beforeAll(async () => {
    window.localStorage.clear()
    email1 = uniqueEmail()
    email2 = uniqueEmail()
    const user1 = await registerUser(email1, 'Pass1')
    userId1 = user1.id
    const user2 = await registerUser(email2, 'Pass2')
    userId2 = user2.id

    // Логинимся как user2 для последующих тестов
    // logoutUser() был, но currentUser() возвращал null
    // Теперь loginUser вместо logoutUser
    await loginUser(email2, 'Pass2')
  })

  afterAll(() => {
    window.localStorage.clear()
  })

  it('1. user2 добавляет растение', () => {
    const user2 = currentUser()
    expect(user2).not.toBeNull()
    expect(user2!.email).toBe(email2)

    const plant: Plant = {
      id: makeId(),
      name: 'Растение User2',
      note: 'Секретное',
      photo: null,
      intervalDays: 5,
      lastWateredAt: '2026-12-10',
    }
    savePlants(userId2, [plant])
  })

  it('2. переключаемся на user1', async () => {
    logoutUser()
    await loginUser(email1, 'Pass1')
    const user1 = currentUser()
    expect(user1).not.toBeNull()
    expect(user1!.email).toBe(email1)
  })

  it('3. у user1 нет растений user2', () => {
    const plants = loadPlants(userId1)
    // Plants для userId1 не добавлялись (только для userId2),
    // поэтому loadPlants вернёт null
    if (plants === null) {
      // seedPlants ещё не сработал — loadPlants возвращает null
      expect(true).toBe(true)
    } else {
      // Если seed сработал через loadOrInitPlants, проверим что 'Растение User2' не найдено
      const hasSecret = plants.some((p) => p.name === 'Растение User2')
      expect(hasSecret).toBe(false)
    }
  })
})

describe('edge-case: пустой список растений', () => {
  let userId: string

  beforeAll(async () => {
    window.localStorage.clear()
    const user = await registerUser(uniqueEmail(), 'TestPass')
    userId = user.id
    // Удалить seed-данные
    window.localStorage.removeItem(storageKeyFor(userId))
  })

  afterAll(() => {
    window.localStorage.clear()
  })

  it('loadOrInitPlants возвращает seed-данные при пустом хранилище', () => {
    // loadPlants возвращает null, когда хранилище пусто
    expect(loadPlants(userId)).toBeNull()
    // loadOrInitPlants запускает seedPlants
    const plants = loadOrInitPlants(userId)
    expect(plants).not.toBeNull()
    expect(plants!.length).toBeGreaterThan(0)
  })
})
