// Client-only, don't import from server code or RDBAPI.ts

import Cookies from 'js-cookie'
import { useSyncExternalStore } from 'react'
import { GetUser } from '@global/functions/interface'
import { SESSION_DAYS } from '@global/functions/constants'

export const TOKEN_COOKIE = 'rdbToken'
export const USER_COOKIE = 'rdbUserInfo'

// Must match the cookies set by /api/redirect
const COOKIE_OPTIONS = { path: '/', secure: true, sameSite: 'strict', expires: SESSION_DAYS } as const

const listeners = new Set<() => void>()
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
function emitChange(): void {
  listeners.forEach((listener) => listener())
}

export function getToken(): string | null {
  return Cookies.get(TOKEN_COOKIE) || null
}

function parseUser(raw: string | undefined): GetUser | null {
  if (!raw) return null
  try {
    const user = JSON.parse(raw)
    return user && typeof user === 'object' && typeof user.discordID === 'string' ? (user as GetUser) : null
  } catch {
    return null
  }
}

// Cached so React gets a stable object
let cachedRaw: string | undefined
let cachedUser: GetUser | null = null
export function getStoredUser(): GetUser | null {
  const raw = Cookies.get(USER_COOKIE)
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cachedUser = parseUser(raw)
  }
  return cachedUser
}

// Restarts the session lifetime on each verified visit
export function refreshSession(token: string, user: GetUser): void {
  const raw = JSON.stringify(user)
  const changed = raw !== Cookies.get(USER_COOKIE)
  Cookies.set(TOKEN_COOKIE, token, COOKIE_OPTIONS)
  Cookies.set(USER_COOKIE, raw, COOKIE_OPTIONS)
  if (changed) emitChange()
}

export function clearSession(): void {
  Cookies.remove(TOKEN_COOKIE, { path: '/' })
  Cookies.remove(USER_COOKIE, { path: '/' })
  emitChange()
}

// Null on the server and during hydration, so effects must skip it
const getServerSnapshot = (): null => null

export function useToken(): string | null {
  return useSyncExternalStore(subscribe, getToken, getServerSnapshot)
}

export function useCurrentUser(): GetUser | null {
  return useSyncExternalStore(subscribe, getStoredUser, getServerSnapshot)
}
