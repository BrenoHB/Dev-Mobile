import { LoadStatus } from '@/context/currency-context'
import { useSession } from '@/context/session-context'
import { del, get, post } from '@/lib/api'
import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'

export type Expense = {
  id: number
  title: string
  category: string
  amount: number
  createdAt: string
}

export type Trip = {
  id: number
  name: string
  currency: string
  budget: number
  createdAt: string
  expenses: Expense[]
}

export type TripSummary = Omit<Trip, 'expenses'> & { spent: number; expenseCount: number }

export type TripInput = Pick<Trip, 'name' | 'currency' | 'budget'>

export type ExpenseInput = Pick<Expense, 'title' | 'category' | 'amount'>

export function useTrips() {
  const { session } = useSession()
  const token = session?.token
  const [trips, setTrips] = useState<TripSummary[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')

  const reload = useCallback(() => {
    if (!token) return
    setStatus(current => (current === 'error' ? 'loading' : current))
    get<TripSummary[]>('/trips', token)
      .then(data => {
        setTrips(data)
        setStatus('ready')
      })
      .catch(() => setStatus(current => (current === 'ready' ? 'ready' : 'error')))
  }, [token])

  useFocusEffect(reload)

  const add = async (input: TripInput) => {
    const { expenses, ...trip } = await post<Trip>('/trips', input, token)
    setTrips(current => [{ ...trip, spent: 0, expenseCount: expenses.length }, ...current])
  }

  const remove = async (id: number) => {
    await del(`/trips/${id}`, token)
    setTrips(current => current.filter(trip => trip.id !== id))
  }

  return { trips, status, reload, add, remove }
}

export function useTrip(id: number) {
  const { session } = useSession()
  const token = session?.token
  const [trip, setTrip] = useState<Trip | null>(null)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!token) return
    let active = true
    get<Trip>(`/trips/${id}`, token)
      .then(data => {
        if (!active) return
        setTrip(data)
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })
    return () => {
      active = false
    }
  }, [token, id, attempt])

  const addExpense = async (input: ExpenseInput) => {
    const expense = await post<Expense>(`/trips/${id}/expenses`, input, token)
    setTrip(current => current && { ...current, expenses: [expense, ...current.expenses] })
  }

  const removeExpense = async (expenseId: number) => {
    await del(`/trips/${id}/expenses/${expenseId}`, token)
    setTrip(current => current && { ...current, expenses: current.expenses.filter(expense => expense.id !== expenseId) })
  }

  const reload = () => {
    setStatus('loading')
    setAttempt(current => current + 1)
  }

  return { trip, status, reload, addExpense, removeExpense }
}
