import { LoadStatus } from '@/context/currency-context'
import { useSession } from '@/context/session-context'
import { del, get, patch, post } from '@/lib/api'
import { AlertDirection } from '@/lib/rates'
import { useEffect, useState } from 'react'

export type Alert = {
  id: number
  from: string
  to: string
  target: number
  direction: AlertDirection
  enabled: boolean
  createdAt: string
}

export type AlertInput = Pick<Alert, 'from' | 'to' | 'target' | 'direction'>

export function useAlerts() {
  const { session } = useSession()
  const token = session?.token
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!token) return
    let active = true
    setStatus('loading')
    get<Alert[]>('/alerts', token)
      .then(data => {
        if (!active) return
        setAlerts(data)
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })
    return () => {
      active = false
    }
  }, [token, attempt])

  const add = async (input: AlertInput) => {
    const alert = await post<Alert>('/alerts', input, token)
    setAlerts(current => [alert, ...current])
  }

  const toggle = async (id: number, enabled: boolean) => {
    const alert = await patch<Alert>(`/alerts/${id}`, { enabled }, token)
    setAlerts(current => current.map(item => (item.id === id ? alert : item)))
  }

  const remove = async (id: number) => {
    await del(`/alerts/${id}`, token)
    setAlerts(current => current.filter(item => item.id !== id))
  }

  return { alerts, status, reload: () => setAttempt(current => current + 1), add, toggle, remove }
}
