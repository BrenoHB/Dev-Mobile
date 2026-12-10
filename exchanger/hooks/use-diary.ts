import { LoadStatus } from '@/context/currency-context'
import { useSession } from '@/context/session-context'
import { del, get, post } from '@/lib/api'
import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'

export type DiaryEntry = {
  id: number
  type: 'buy' | 'sell'
  currency: string
  baseCurrency: string
  amount: number
  rate: number
  description: string
  date: string
  createdAt: string
}

export type DiaryInput = Pick<DiaryEntry, 'type' | 'currency' | 'amount' | 'rate' | 'description' | 'date'>

const newestFirst = (a: DiaryEntry, b: DiaryEntry) => b.date.localeCompare(a.date) || b.id - a.id

export function useDiary() {
  const { session } = useSession()
  const token = session?.token
  const [entries, setEntries] = useState<DiaryEntry[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')

  const reload = useCallback(() => {
    if (!token) return
    setStatus(current => (current === 'error' ? 'loading' : current))
    get<DiaryEntry[]>('/diary', token)
      .then(data => {
        setEntries(data)
        setStatus('ready')
      })
      .catch(() => setStatus(current => (current === 'ready' ? 'ready' : 'error')))
  }, [token])

  useFocusEffect(reload)

  const add = async (input: DiaryInput) => {
    const entry = await post<DiaryEntry>('/diary', input, token)
    setEntries(current => [entry, ...current].sort(newestFirst))
  }

  const remove = async (id: number) => {
    await del(`/diary/${id}`, token)
    setEntries(current => current.filter(entry => entry.id !== id))
  }

  return { entries, status, reload, add, remove }
}
