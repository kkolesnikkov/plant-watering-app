import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { registerUser, loginUser, hasAccounts, currentUser, logoutUser } from './auth'
import { makeId } from './id'

// Уникальный email для каждого теста, чтобы не было конфликтов
function uniqueEmail(): string {
  return `test-${makeId().slice(0, 6)}@example.com`
}

describe('auth - register', () => {
  beforeAll(() => {
    // Очистить хранилище перед каждым набором тестов
    window.localStorage.clear()
  })

  afterAll(() => {
    window.localStorage.clear()
  })

  it('регистрация нового пользователя', async () => {
    const email = uniqueEmail()
    const user = await registerUser(email, 'SecurePass123')
    expect(user).toBeDefined()
    expect(user.email).toBe(email)
    expect(user.id).toBeDefined()
    expect(user.passwordHash).toBeDefined()
    expect(user.salt).toBeDefined()
    expect(user.iterations).toBe(120_000)
  })

  it('не допускает дубликат email', async () => {
    const email = uniqueEmail()
    await registerUser(email, 'Password1')
    await expect(registerUser(email, 'Password2')).rejects.toThrow(
      'Аккаунт с таким email уже существует',
    )
  })

  it('нормализует email в нижний регистр', async () => {
    const email = 'TEST@Example.COM'
    const user = await registerUser(email, 'Password')
    expect(user.email).toBe('test@example.com')
  })

  it('hasAccounts возвращает true после регистрации', async () => {
    expect(hasAccounts()).toBe(true)
  })
})

describe('auth - login', () => {
  let email: string

  beforeAll(() => {
    window.localStorage.clear()
    email = uniqueEmail()
    // registerUser очищает localStorage после себя, но после registration localStorage
    // заполнен данными пользователя. login будет работать с ними.
    // Но чтобы не было конфликта с предыдущим тестом, создадим нового юзера:
    // registerUser уже создал и залогинил пользователя.
  })

  afterAll(() => {
    window.localStorage.clear()
  })

  it('логин существующего пользователя', async () => {
    const user = await loginUser(email, 'SecurePass123')
    expect(user).toBeDefined()
    expect(user.email).toBe(email)
  })

  it('отклоняет неверный пароль', async () => {
    await expect(loginUser(email, 'WrongPassword')).rejects.toThrow('Неверный email или пароль')
  })

  it('отклоняет несуществующий email', async () => {
    await expect(
      loginUser('nonexistent@example.com', 'Password'),
    ).rejects.toThrow('Неверный email или пароль')
  })

  it('currentUser возвращает залогиненного пользователя', async () => {
    const user = currentUser()
    expect(user).not.toBeNull()
    expect(user!.email).toBe(email)
  })
})

describe('auth - logout', () => {
  let email: string

  beforeAll(async () => {
    window.localStorage.clear()
    email = uniqueEmail()
    await registerUser(email, 'LogoutPass')
  })

  afterAll(() => {
    window.localStorage.clear()
  })

  it('logout удаляет сессию и currentUser', async () => {
    logoutUser()
    expect(currentUser()).toBeNull()
    // Но пользователь всё ещё есть в хранилище
    expect(hasAccounts()).toBe(true)
  })

  it('после logout нельзя войти с тем же session', async () => {
    // currentUser null → нельзя получить данные
    expect(currentUser()).toBeNull()
  })
})

describe('auth - password security', () => {
  beforeAll(() => {
    window.localStorage.clear()
  })

  afterAll(() => {
    window.localStorage.clear()
  })

  it('разные пароли дают разные хеши', async () => {
    const email1 = uniqueEmail()
    const email2 = uniqueEmail()
    const user1 = await registerUser(email1, 'Password1')
    const user2 = await registerUser(email2, 'Password2')
    expect(user1.passwordHash).not.toBe(user2.passwordHash)
  })

  it('один пароль → одинаковый хеш для разных пользователей', async () => {
    const email1 = uniqueEmail()
    const email2 = uniqueEmail()
    const user1 = await registerUser(email1, 'SamePass')
    const user2 = await registerUser(email2, 'SamePass')
    // hash одинаковый, salt разный
    expect(user1.passwordHash).toBe(user2.passwordHash)
    expect(user1.salt).not.toBe(user2.salt)
    expect(user1.iterations).toBe(120_000)
  })
})
