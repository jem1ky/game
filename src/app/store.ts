import { configureStore } from '@reduxjs/toolkit'
import authReducer from '../features/auth/authSlice'
import type { AuthState, RegisteredUser } from '../features/auth/types'
import messengerReducer from '../features/messenger/messengerSlice'
import type { MessengerState } from '../features/messenger/types'

const APP_STORAGE_KEY = 'pulse-chat-state-v2'
const LEGACY_MESSENGER_STORAGE_KEY = 'messenger-state-v1'

const isMessengerState = (value: unknown): value is MessengerState => {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const candidate = value as Partial<MessengerState>

  return (
    Array.isArray(candidate.chats) &&
    typeof candidate.activeChatId === 'string' &&
    typeof candidate.searchQuery === 'string'
  )
}

const normalizeRegisteredUser = (value: unknown): RegisteredUser | null => {
  if (typeof value !== 'object' || value === null) {
    return null
  }

  const candidate = value as Partial<RegisteredUser>

  if (
    typeof candidate.fullName !== 'string' ||
    typeof candidate.nickname !== 'string' ||
    typeof candidate.email !== 'string' ||
    typeof candidate.createdAt !== 'string'
  ) {
    return null
  }

  return {
    fullName: candidate.fullName,
    nickname: candidate.nickname,
    email: candidate.email,
    password: typeof candidate.password === 'string' ? candidate.password : '',
    createdAt: candidate.createdAt,
  }
}

const normalizeAuthState = (value: unknown): AuthState | null => {
  if (typeof value !== 'object' || value === null) {
    return null
  }

  const candidate = value as Partial<AuthState>
  const normalizedUser = normalizeRegisteredUser(candidate.registeredUser)

  if (!(candidate.registeredUser === null || normalizedUser !== null)) {
    return null
  }

  const registeredUser = normalizedUser ?? null

  return {
    registeredUser,
    isAuthenticated:
      typeof candidate.isAuthenticated === 'boolean'
        ? candidate.isAuthenticated
        : registeredUser !== null,
  }
}

type PersistedState = { messenger: MessengerState; auth: AuthState }

const normalizePersistedState = (value: unknown): PersistedState | null => {
  if (typeof value !== 'object' || value === null) {
    return null
  }

  const candidate = value as Partial<PersistedState>

  if (!isMessengerState(candidate.messenger)) {
    return null
  }

  const auth = normalizeAuthState(candidate.auth)
  if (!auth) {
    return null
  }

  return {
    messenger: candidate.messenger,
    auth,
  }
}

const loadPreloadedState = (): PersistedState | undefined => {
  if (typeof window === 'undefined') {
    return undefined
  }

  const raw = localStorage.getItem(APP_STORAGE_KEY)

  if (!raw) {
    const legacyRaw = localStorage.getItem(LEGACY_MESSENGER_STORAGE_KEY)

    if (!legacyRaw) {
      return undefined
    }

    try {
      const legacyParsed = JSON.parse(legacyRaw) as unknown

      if (!isMessengerState(legacyParsed)) {
        return undefined
      }

      return {
        messenger: legacyParsed,
        auth: {
          registeredUser: null,
          isAuthenticated: false,
        },
      }
    } catch {
      return undefined
    }
  }

  try {
    const parsed = JSON.parse(raw) as unknown
    const normalized = normalizePersistedState(parsed)

    return normalized ?? undefined
  } catch {
    return undefined
  }
}

export const store = configureStore({
  reducer: {
    auth: authReducer,
    messenger: messengerReducer,
  },
  preloadedState: loadPreloadedState(),
})

if (typeof window !== 'undefined') {
  store.subscribe(() => {
    const state = store.getState()
    const persistedState: PersistedState = {
      auth: state.auth,
      messenger: state.messenger,
    }

    localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(persistedState))
  })
}

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
