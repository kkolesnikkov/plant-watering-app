import type { AuthUser } from '../types'
import { makeId } from './id'
import { supabase } from './supabase'

const AUTH_KEY = 'plant-watering:auth:v1'
const SESSION_KEY = 'plant-watering:session:v1'
const PBKDF2_ITERATIONS = 120_000

type AuthStore = {
  users: AuthUser[]
}

type Session = {
  userId: string
  createdAt: string
  expiresAt: string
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

export function loadSession(): Session | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return null
    const session = parsed as Record<string, unknown>
    if (typeof session.userId !== 'string') return null

    const createdAt = String(session.createdAt ?? '')
    let expiresAt: string | undefined = session.expiresAt
      ? String(session.expiresAt)
      : undefined

    // Back-compat: sessions without expiresAt expire after createdAt + 30 days
    if (!expiresAt) {
      expiresAt = new Date(new Date(createdAt).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
    }

    // Reject expired sessions
    if (new Date() > new Date(expiresAt)) return null

    return { userId: String(session.userId), createdAt, expiresAt }
  } catch {
    return null
  }
}

export function saveSession(userId: string): void {
  try {
    const now = new Date()
    const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
    window.localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ userId, createdAt: now.toISOString(), expiresAt }),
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

export async function verifyPassword(password: string, user: AuthUser): Promise<boolean> {
  const expected = base64ToBytes(user.passwordHash)
  const actual = await deriveHash(password, base64ToBytes(user.salt), user.iterations)
  if (expected.length !== actual.length) return false
  let difference = 0
  for (let i = 0; i < expected.length; i += 1) {
    difference |= expected[i] ^ actual[i]
  }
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
  if (new Date() > new Date(session.expiresAt)) {
    try {
      window.localStorage.removeItem(SESSION_KEY)
    } catch {
      // ignore
    }
    return null
  }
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
    provider: 'local',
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

// ---------------------------------------------------------------------------
// Supabase Auth helpers
// ---------------------------------------------------------------------------

export type SupabaseAuthResult = {
  email: string
  userId: string
  provider: 'google'
}

/**
 * Sign in with Google via Supabase OAuth.
 * Opens a new window for the Google consent flow.
 */
export async function supabaseSignIn(): Promise<SupabaseAuthResult> {
  if (!supabase) throw new AuthError('OAuth не настроен')
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin + window.location.pathname,
    },
  })

  if (error) {
    throw new AuthError(error.message)
  }

  // After Google consent the browser redirects back —
  // nothing more to do here; the redirect will re-run this module.
  return { email: '', userId: '', provider: 'google' }
}

/**
 * Called on page load after a potential OAuth redirect.
 * Returns a local-style AuthUser if a Supabase session exists,
 * or null.  Creates a synthetic user so the rest of the app
 * doesn't need to know about Supabase.
 */
export async function checkSupabaseSession(): Promise<AuthUser | null> {
  if (!supabase) return null
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session) return null

  const profile = session.user

  // Build a synthetic AuthUser backed by Supabase Auth.
  // The real credentials live in Supabase; we just need a local
  // shape so usePlants / PlantsApp can read user.id & email.
  const user: AuthUser = {
    id: profile.id,
    email: profile.email ?? '',
    passwordHash: '',
    salt: '',
    iterations: 0,
    createdAt: profile.created_at ?? new Date().toISOString(),
    provider: 'google',
  }

  // Save session locally so currentUser() also works for local users
  saveSession(user.id)
  return user
}

/**
 * Sign out from Supabase (used when user clicks the logout button
 * and they authenticated via Google).
 */
export async function supabaseSignOut(): Promise<void> {
  if (supabase) await supabase.auth.signOut()
  logoutUser()
}
