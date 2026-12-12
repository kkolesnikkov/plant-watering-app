import type { AuthUser } from '../types'
import { makeId } from './id'

const AUTH_KEY = 'plant-watering:auth:v1'
const SESSION_KEY = 'plant-watering:session:v1'
const PBKDF2_ITERATIONS = 120_000

type AuthStore = {
  users: AuthUser[]
}

type Session = {
  userId: string
  createdAt: string
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AuthError'
  }
}

function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== 'object' || value === null) return false
  const user = value as Record<string, unknown>
  return (
    typeof user.id === 'string' &&
    typeof user.email === 'string' &&
    typeof user.passwordHash === 'string' &&
    typeof user.salt === 'string' &&
    typeof user.iterations === 'number' &&
    Number.isInteger(user.iterations) &&
    user.iterations > 0 &&
    typeof user.createdAt === 'string'
  )
}

function loadStore(): AuthStore {
  try {
    const raw = window.localStorage.getItem(AUTH_KEY)
    if (!raw) return { users: [] }
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return { users: [] }
    const users = (parsed as { users?: unknown }).users
    if (!Array.isArray(users)) return { users: [] }
    return { users: users.filter(isAuthUser) }
  } catch {
    return { users: [] }
  }
}

function saveStore(store: AuthStore): void {
  try {
    window.localStorage.setItem(AUTH_KEY, JSON.stringify(store))
  } catch {
    throw new AuthError('Не удалось сохранить аккаунт: нет места в браузере')
  }
}

function loadSession(): Session | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return null
    const session = parsed as Record<string, unknown>
    if (typeof session.userId !== 'string') return null
    return { userId: session.userId, createdAt: String(session.createdAt ?? '') }
  } catch {
    return null
  }
}

function saveSession(userId: string): void {
  try {
    window.localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ userId, createdAt: new Date().toISOString() }),
    )
  } catch {
    throw new AuthError('Не удалось сохранить сессию: нет места в браузере')
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

async function deriveHash(
  password: string,
  salt: Uint8Array,
  iterations: number,
): Promise<Uint8Array> {
  if (!globalThis.crypto?.subtle) {
    throw new AuthError('Браузер не поддерживает безопасное хеширование пароля')
  }
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    key,
    256,
  )
  return new Uint8Array(bits)
}

async function hashPassword(password: string): Promise<{
  hash: string
  salt: string
  iterations: number
}> {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16))
  const hash = await deriveHash(password, salt, PBKDF2_ITERATIONS)
  return {
    hash: bytesToBase64(hash),
    salt: bytesToBase64(salt),
    iterations: PBKDF2_ITERATIONS,
  }
}

async function verifyPassword(password: string, user: AuthUser): Promise<boolean> {
  const expected = base64ToBytes(user.passwordHash)
  const actual = await deriveHash(password, base64ToBytes(user.salt), user.iterations)
  if (expected.length !== actual.length) return false
  let difference = 0
  for (let i = 0; i < expected.length; i += 1) difference |= expected[i] ^ actual[i]
  return difference === 0
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function hasAccounts(): boolean {
  return loadStore().users.length > 0
}

export function currentUser(): AuthUser | null {
  const session = loadSession()
  if (!session) return null
  const user = loadStore().users.find((item) => item.id === session.userId)
  if (!user) {
    try {
      window.localStorage.removeItem(SESSION_KEY)
    } catch {
      // ignore
    }
    return null
  }
  return user
}

export async function registerUser(email: string, password: string): Promise<AuthUser> {
  const normalized = normalizeEmail(email)
  const store = loadStore()

  if (store.users.some((user) => user.email === normalized)) {
    throw new AuthError('Аккаунт с таким email уже существует')
  }

  const { hash, salt, iterations } = await hashPassword(password)
  const user: AuthUser = {
    id: makeId(),
    email: normalized,
    passwordHash: hash,
    salt,
    iterations,
    createdAt: new Date().toISOString(),
  }

  saveStore({ users: [...store.users, user] })
  saveSession(user.id)
  return user
}

export async function loginUser(email: string, password: string): Promise<AuthUser> {
  const normalized = normalizeEmail(email)
  const user = loadStore().users.find((item) => item.email === normalized)

  if (!user || !(await verifyPassword(password, user))) {
    throw new AuthError('Неверный email или пароль')
  }

  saveSession(user.id)
  return user
}

export function logoutUser(): void {
  try {
    window.localStorage.removeItem(SESSION_KEY)
  } catch {
    // ignore
  }
}
