import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  registerUser,
  loginUser,
  logoutUser,
  currentUser,
  hasAccounts,
  loadSession,
} from './auth'
import { loadOrInitPlants, loadPlants, savePlants, saveHistory } from './storage'

// Все данные здесь вымышленные: домен example.test не существует,
// пароли используются только внутри тестов и не относятся к реальным аккаунтам.

const PASSWORD_A = 'SecurePass123'
const PASSWORD_B = 'SecurePass456'
const GENERIC_LOGIN_ERROR = 'Неверный email или пароль'

function fakeEmail(localPart: string): string {
  return `${localPart}@example.test`
}

// Возвращает текст ошибки входа. Если вход неожиданно удался, тест падает,
// а не сравнивает пустые значения.
async function loginErrorMessage(email: string, password: string): Promise<string> {
  try {
    await loginUser(email, password)
  } catch (e) {
    return e instanceof Error ? e.message : String(e)
  }
  throw new Error('loginUser должен был бросить ошибку, но вход удался')
}

// ---------------------------------------------------------------------------
// 1. Изоляция аккаунтов
// ---------------------------------------------------------------------------

describe('account isolation', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => localStorage.clear())

  it('аккаунт A создаёт растение, аккаунт B его не видит и не получает демо-данные', async () => {
    const userA = await registerUser(fakeEmail('iso-a'), PASSWORD_A)

    // Первый аккаунт получает демо-данные и добавляет своё растение
    const seeded = loadOrInitPlants(userA.id)
    expect(seeded.length).toBeGreaterThan(0)
    savePlants(userA.id, [
      ...seeded,
      {
        id: 'plant-test-a',
        name: 'Тест-A',
        note: '',
        photo: null,
        intervalDays: 7,
        lastWateredAt: '2026-01-01',
      },
    ])
    logoutUser()

    // Второй аккаунт: пустой список, чужого растения нет
    const userB = await registerUser(fakeEmail('iso-b'), PASSWORD_B)
    const plantsB = loadOrInitPlants(userB.id)
    expect(plantsB).toHaveLength(0)
    expect((loadPlants(userB.id) ?? []).some((p) => p.name === 'Тест-A')).toBe(false)
  })

  it('аккаунт A после выхода и входа снова видит своё растение', async () => {
    const email = fakeEmail('relogin')
    const user = await registerUser(email, PASSWORD_A)

    savePlants(user.id, [
      {
        id: 'plant-test-1',
        name: 'Тест-A',
        note: '',
        photo: null,
        intervalDays: 7,
        lastWateredAt: '2026-01-01',
      },
    ])
    saveHistory(user.id, [
      { id: 'hist-1', plantId: 'plant-test-1', wateredAt: '2026-01-01' },
    ])

    logoutUser()
    expect(currentUser()).toBeNull()

    const sameUser = await loginUser(email, PASSWORD_A)
    expect(sameUser.id).toBe(user.id)

    const plants = loadPlants(user.id) ?? []
    expect(plants).toHaveLength(1)
    expect(plants[0].name).toBe('Тест-A')
  })

  it('гость (без сессии) не имеет активного пользователя', async () => {
    // До регистрации аккаунтов нет
    expect(hasAccounts()).toBe(false)
    expect(currentUser()).toBeNull()
    expect(loadSession()).toBeNull()

    // После выхода сессии тоже нет, хотя данные аккаунта остаются в хранилище
    const user = await registerUser(fakeEmail('guest-check'), PASSWORD_A)
    savePlants(user.id, [])
    logoutUser()
    expect(currentUser()).toBeNull()
    expect(loadSession()).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// 2. Сообщения об ошибках входа: не раскрывают, существует ли аккаунт
// ---------------------------------------------------------------------------

describe('error messages: no account enumeration', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => localStorage.clear())

  it('несуществующий email даёт общее сообщение', async () => {
    const message = await loginErrorMessage(fakeEmail('ghost'), 'AnyPassword123')
    expect(message).toBe(GENERIC_LOGIN_ERROR)
  })

  it('верный email и неверный пароль дают общее сообщение', async () => {
    const email = fakeEmail('msg-test')
    await registerUser(email, PASSWORD_A)
    logoutUser()

    const message = await loginErrorMessage(email, 'WrongPass456')
    expect(message).toBe(GENERIC_LOGIN_ERROR)
  })

  it('сообщения для существующего и несуществующего email одинаковы', async () => {
    const email = fakeEmail('msg-test2')
    await registerUser(email, PASSWORD_A)
    logoutUser()

    const wrongPassword = await loginErrorMessage(email, 'WrongPass456')
    const unknownEmail = await loginErrorMessage(fakeEmail('ghost2'), 'AnyPass123')

    expect(wrongPassword).toBe(unknownEmail)
    expect(wrongPassword).toBe(GENERIC_LOGIN_ERROR)
  })
})

// ---------------------------------------------------------------------------
// 3. Пароль не хранится в localStorage открытым текстом
// ---------------------------------------------------------------------------

describe('localStorage: no plaintext password', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => localStorage.clear())

  it('в хранилище аккаунтов нет открытого пароля', async () => {
    const password = 'MySecretPassword2026!'
    await registerUser(fakeEmail('secret'), password)

    const raw = localStorage.getItem('plant-watering:auth:v1')
    expect(raw).not.toBeNull()
    expect(raw).not.toContain(password)

    const parsed = JSON.parse(raw!)
    for (const user of parsed.users) {
      expect(user.password).toBeUndefined()
      expect(user.passwordHash).toBeDefined()
      expect(user.salt).toBeDefined()
    }
  })

  it('в сессии нет пароля', async () => {
    const password = 'Password123'
    await registerUser(fakeEmail('sess'), password)

    const raw = localStorage.getItem('plant-watering:session:v1')
    expect(raw).not.toBeNull()
    expect(raw).not.toContain(password)

    const parsed = JSON.parse(raw!)
    expect(parsed.password).toBeUndefined()
    expect(parsed.userId).toBeDefined()
  })
})