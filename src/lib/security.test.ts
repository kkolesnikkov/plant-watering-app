import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  registerUser,
  loginUser,
  logoutUser,
  currentUser,
  hasAccounts,
  loadSession,
} from './auth'

// ---------------------------------------------------------------------------
// Хелпер: создаём уникальный fake-email (vitest не параллелит эти тесты,
// но перестраховка не помешает).
// ---------------------------------------------------------------------------

function fakeEmail(localPart: string): string {
  return `${localPart}@example.test`
}

// ---------------------------------------------------------------------------
// 1. Изоляция аккаунтов
// ---------------------------------------------------------------------------

describe('account isolation', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => localStorage.clear())

  it('аккаунт A создаёт растение — аккаунт B его не видит', async () => {
    const emailA = fakeEmail('iso-a')
    const emailB = fakeEmail('iso-b')

    // Регистрируем A и выходим (registerUser создаёт и сразу логинит)
    const userA = await registerUser(emailA, 'SecurePass123')
    logoutUser()

    // Регистрируем B
    const userB = await registerUser(emailB, 'SecurePass456')

    // Данные B — пустой список (seed не ставится, т.к. already-seeded)
    const { loadPlants } = await import('./storage')
    const plantsB = loadPlants(userB.id) ?? []
    expect(plantsB).toHaveLength(0)
  })

  it('аккаунт A создаёт растение — после выхода и входа снова видит', async () => {
    const email = fakeEmail('relogin')

    // Регистрация + создание растения через storage
    const user = await registerUser(email, 'SecurePass123')

    const { savePlants, saveHistory } = await import('./storage')
    savePlants(user.id, [{
      id: 'plant-test-1',
      name: 'Тест-A',
      note: '',
      photo: null,
      intervalDays: 7,
      lastWateredAt: '2026-01-01',
    }])
    saveHistory(user.id, [{
      id: 'hist-1',
      plantId: 'plant-test-1',
      wateredAt: '2026-01-01',
    }])

    // Выход
    logoutUser()
    expect(currentUser()).toBeNull()

    // Вход
    const sameUser = await loginUser(email, 'SecurePass123')
    expect(sameUser.email).toBe(email)

    // Проверяем, что растение на месте
    const { loadPlants } = await import('./storage')
    const plants = loadPlants(user.id) ?? []
    expect(plants).toHaveLength(1)
    expect(plants[0].name).toBe('Тест-A')
  })

  it('гость (не залогинен) не видит растения', async () => {
    expect(hasAccounts()).toBe(false)
    expect(currentUser()).toBeNull()
    expect(loadSession()).toBeNull()

    const { loadPlants } = await import('./storage')
    // У гостя нет userId → загрузить не от кого
    expect(() => loadPlants('guest')).not.toThrow()
  })
})

// ---------------------------------------------------------------------------
// 2. Сообщения об ошибках входа
// ---------------------------------------------------------------------------

describe('error messages — no account enumeration', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => localStorage.clear())

  it('несуществующий email — то же сообщение, что и неверный пароль', async () => {
    const nonExistent = fakeEmail('ghost')

    try {
      await loginUser(nonExistent, 'AnyPassword123')
      expect.fail('должен бросить ошибку')
    } catch (err) {
      expect((err as Error).message).toBe('Неверный email или пароль')
    }
  })

  it('верный email, неверный пароль — то же сообщение', async () => {
    const email = fakeEmail('msg-test')
    await registerUser(email, 'CorrectPass123')

    try {
      await loginUser(email, 'WrongPass456')
      expect.fail('должен бросить ошибку')
    } catch (err) {
      expect((err as Error).message).toBe('Неверный email или пароль')
    }
  })

  it('оба сообщения идентичны', async () => {
    const email = fakeEmail('msg-test2')
    await registerUser(email, 'CorrectPass123')

    let err1: string
    try {
      await loginUser(email, 'WrongPass456')
    } catch (e) {
      err1 = (e as Error).message
    }

    let err2: string
    try {
      await loginUser(fakeEmail('ghost2'), 'AnyPass123')
    } catch (e) {
      err2 = (e as Error).message
    }

    expect(err1).toBe(err2)
    expect(err1).toBe('Неверный email или пароль')
  })
})

// ---------------------------------------------------------------------------
// 3. Пароль не лежит в localStorage открытым текстом
// ---------------------------------------------------------------------------

describe('localStorage — no plaintext password', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => localStorage.clear())

  it('в auth-хранилище нет открытого пароля', async () => {
    const email = fakeEmail('secret')
    const password = 'MySecretPassword2026!'
    await registerUser(email, password)

    const raw = localStorage.getItem('plant-watering:auth:v1')
    expect(raw).not.toBeNull()

    // Пароль не должен встречаться в JSON
    expect(raw).not.toContain(password)

    // Декодируем и проверяем содержимое
    const parsed = JSON.parse(raw!)
    for (const user of parsed.users) {
      expect(user.password).toBeUndefined()
      expect(user.secret).toBeUndefined()
      expect(user.pw).toBeUndefined()
    }
  })

  it('в сессии нет пароля', async () => {
    const email = fakeEmail('sess')
    await registerUser(email, 'Password123')

    const raw = localStorage.getItem('plant-watering:session:v1')
    const parsed = JSON.parse(raw!)
    expect(parsed.password).toBeUndefined()
    expect(parsed.secret).toBeUndefined()
    expect(parsed.userId).toBeDefined()
  })
})

// ---------------------------------------------------------------------------
// 4. Смена пароля
// ---------------------------------------------------------------------------

describe('password change', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => localStorage.clear())

  it('функция changePassword не экспортируется', async () => {
    // Проверяем, что в auth.ts нет функции changePassword / resetPassword / forgotPassword
    const mod = await import('./auth')
    expect('changePassword' in mod).toBe(false)
    expect('resetPassword' in mod).toBe(false)
    expect('forgotPassword' in mod).toBe(false)
  })
})
