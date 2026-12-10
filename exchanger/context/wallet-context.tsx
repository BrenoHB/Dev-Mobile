import { LoadStatus } from '@/context/currency-context'
import { useSession } from '@/context/session-context'
import { get, post } from '@/lib/api'
import { ReactNode, createContext, useContext, useEffect, useState } from 'react'

export type Wallet = {
  balance: number
  holdings: { currency: string; amount: number }[]
}

type WalletContextValue = {
  wallet: Wallet
  status: LoadStatus
  reload: () => void
  deposit: (amount: number) => Promise<void>
  buy: (currency: string, amount: number) => Promise<void>
  exchange: (from: string, to: string, amount: number) => Promise<void>
}

const EMPTY_WALLET: Wallet = { balance: 0, holdings: [] }

const WalletContext = createContext<WalletContextValue | null>(null)

export function WalletProvider({ children }: { children: ReactNode }) {
  const { session } = useSession()
  const token = session?.token
  const [wallet, setWallet] = useState<Wallet>(EMPTY_WALLET)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    setWallet(EMPTY_WALLET)
    if (!token) return
    let active = true
    setStatus('loading')
    get<Wallet>('/wallet', token)
      .then(data => {
        if (!active) return
        setWallet(data)
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })
    return () => {
      active = false
    }
  }, [token, attempt])

  const update = (data: Wallet) => {
    setWallet(data)
    setStatus('ready')
  }

  const value: WalletContextValue = {
    wallet,
    status,
    reload: () => setAttempt(current => current + 1),
    deposit: async amount => update(await post<Wallet>('/wallet/deposits', { amount }, token)),
    buy: async (currency, amount) => update(await post<Wallet>('/wallet/purchases', { currency, amount }, token)),
    exchange: async (from, to, amount) => update(await post<Wallet>('/wallet/exchanges', { from, to, amount }, token)),
  }

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
}

export function useWallet() {
  const context = useContext(WalletContext)
  if (!context) {
    throw new Error('useWallet precisa estar dentro de um WalletProvider')
  }
  return context
}
