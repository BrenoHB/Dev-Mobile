import { useSession } from '@/context/session-context'
import { Currency } from '@/data/currencies'
import { del, get, put } from '@/lib/api'
import { ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

export type LoadStatus = 'loading' | 'ready' | 'error'

type CurrencyContextValue = {
  status: LoadStatus
  reload: () => void
  currencies: Currency[]
  getCurrency: (code: string) => Currency | undefined
  from: Currency
  to: Currency
  setFrom: (code: string) => void
  setTo: (code: string) => void
  swap: () => void
  favorites: string[]
  toggleFavorite: (code: string) => Promise<void>
}

type CurrenciesResponse = { updatedAt: string; currencies: Currency[] }

const CurrencyContext = createContext<CurrencyContextValue | null>(null)

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const { session } = useSession()
  const token = session?.token

  const [status, setStatus] = useState<LoadStatus>('loading')
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [fromCode, setFromCode] = useState('BRL')
  const [toCode, setToCode] = useState('USD')
  const [favorites, setFavorites] = useState<string[]>([])

  const reload = useCallback(() => {
    get<CurrenciesResponse>('/currencies')
      .then(data => {
        setCurrencies(data.currencies)
        setStatus('ready')
      })
      .catch(() => setStatus(current => (current === 'ready' ? 'ready' : 'error')))
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  useEffect(() => {
    if (!token) {
      setFavorites([])
      return
    }
    let active = true
    get<string[]>('/favorites', token)
      .then(list => {
        if (active) setFavorites(list)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [token])

  const value = useMemo(() => {
    const getCurrency = (code: string) => currencies.find(currency => currency.code === code)

    return {
      status,
      reload: () => {
        if (status === 'error') setStatus('loading')
        reload()
      },
      currencies,
      getCurrency,
      from: getCurrency(fromCode) as Currency,
      to: getCurrency(toCode) as Currency,
      setFrom: (code: string) => {
        if (!getCurrency(code)) return
        if (code === toCode) setToCode(fromCode)
        setFromCode(code)
      },
      setTo: (code: string) => {
        if (!getCurrency(code)) return
        if (code === fromCode) setFromCode(toCode)
        setToCode(code)
      },
      swap: () => {
        setFromCode(toCode)
        setToCode(fromCode)
      },
      favorites,
      toggleFavorite: async (code: string) => {
        if (!token) return
        const isFavorite = favorites.includes(code)
        setFavorites(isFavorite ? favorites.filter(item => item !== code) : [...favorites, code])
        try {
          if (isFavorite) await del(`/favorites/${code}`, token)
          else await put(`/favorites/${code}`, undefined, token)
        } catch {
          setFavorites(favorites)
        }
      },
    }
  }, [status, reload, currencies, fromCode, toCode, favorites, token])

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
}

export function useCurrency() {
  const context = useContext(CurrencyContext)

  if (!context) {
    throw new Error('useCurrency precisa estar dentro de um CurrencyProvider')
  }

  return context
}
