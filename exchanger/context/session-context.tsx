import { ApiError, get, post, setUnauthorizedHandler } from '@/lib/api'
import { getItem, removeItem, setItem } from '@/lib/storage'
import { ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'session'

export type SessionUser = {
  id: number
  name: string
  email: string
  createdAt: string
  notificationsEnabled: boolean
}

export type Session = {
  token: string
  user: SessionUser
}

type SessionContextValue = {
  session: Session | null
  isLoading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  updateUser: (user: SessionUser) => Promise<void>
}

const SessionContext = createContext<SessionContextValue | null>(null)

async function readStoredSession(): Promise<Session | null> {
  const stored = await getItem(STORAGE_KEY)
  if (!stored) return null

  try {
    return JSON.parse(stored) as Session
  } catch {
    return null
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const saveSession = useCallback(async (next: Session | null) => {
    setSession(next)
    if (next) await setItem(STORAGE_KEY, JSON.stringify(next))
    else await removeItem(STORAGE_KEY)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => saveSession(null))
    return () => setUnauthorizedHandler(null)
  }, [saveSession])

  // Ao abrir o app, recupera a sessão salva e confere com a API se o token ainda vale
  useEffect(() => {
    let active = true

    readStoredSession()
      .then(async stored => {
        if (!active) return
        setSession(stored)
        setIsLoading(false)
        if (!stored) return

        try {
          const user = await get<SessionUser>('/users/me', stored.token)
          if (active) await saveSession({ token: stored.token, user })
        } catch (error) {
          // Sem conexão mantém a sessão; token expirado ou inválido desloga
          if (active && error instanceof ApiError && error.status === 401) {
            await saveSession(null)
          }
        }
      })
      .catch(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [saveSession])

  const value = useMemo(
    () => ({
      session,
      isLoading,
      signIn: async (email: string, password: string) => {
        const next = await post<Session>('/sessions', { email, password })
        await saveSession(next)
      },
      signOut: () => saveSession(null),
      updateUser: async (user: SessionUser) => {
        if (session) await saveSession({ ...session, user })
      },
    }),
    [session, isLoading, saveSession],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  const context = useContext(SessionContext)

  if (!context) {
    throw new Error('useSession precisa estar dentro de um SessionProvider')
  }

  return context
}
