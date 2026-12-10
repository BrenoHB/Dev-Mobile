import { LoadStatus } from '@/context/currency-context'
import { Period } from '@/data/history'
import { get } from '@/lib/api'
import { useEffect, useState } from 'react'

export type RatePoint = { date: string; rate: number }

type HistoryResponse = { points: RatePoint[] }

export function useRateHistory(from: string, to: string, period: Period) {
  const [points, setPoints] = useState<RatePoint[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (from === to) {
      setPoints([])
      setStatus('ready')
      return
    }

    let active = true
    setStatus('loading')
    get<HistoryResponse>(`/rates/history?from=${from}&to=${to}&period=${period}`)
      .then(data => {
        if (!active) return
        setPoints(data.points)
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })
    return () => {
      active = false
    }
  }, [from, to, period, attempt])

  return { points, status, reload: () => setAttempt(current => current + 1) }
}
