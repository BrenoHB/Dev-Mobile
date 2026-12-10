export type TrendDirection = 'up' | 'down' | 'flat'

export const TREND_THRESHOLD = 0.5

function percent(from: number, to: number) {
  return ((to - from) / from) * 100
}

export function firstLastChange(values: number[]) {
  if (values.length < 2) return null
  return percent(values[0], values[values.length - 1])
}

export function lastDayChange(values: number[]) {
  if (values.length < 2) return null
  return percent(values[values.length - 2], values[values.length - 1])
}

// Regressão linear (mínimos quadrados): variação da reta do primeiro ao último ponto
export function trendChange(values: number[]) {
  if (values.length < 2) return null
  const middle = (values.length - 1) / 2
  const average = values.reduce((total, value) => total + value, 0) / values.length
  let numerator = 0
  let denominator = 0
  values.forEach((value, index) => {
    numerator += (index - middle) * (value - average)
    denominator += (index - middle) ** 2
  })
  const slope = numerator / denominator
  return percent(average - slope * middle, average + slope * middle)
}

export function trendDirection(change: number): TrendDirection {
  if (Math.abs(change) < TREND_THRESHOLD) return 'flat'
  return change > 0 ? 'up' : 'down'
}

type Trade = { type: 'buy' | 'sell'; amount: number; rate: number }

export const NO_COMPARISON = 'Não foi possível comparar a cotação com a atual'

export function diaryResult(entry: Trade, currentRate: number) {
  const difference = entry.type === 'buy' ? currentRate - entry.rate : entry.rate - currentRate
  return difference * entry.amount
}

export type AlertDirection = 'above' | 'below'

export function alertDirection(target: number, current: number): AlertDirection {
  return target > current ? 'above' : 'below'
}

export function alertReached(alert: { direction: AlertDirection; target: number }, current: number) {
  return alert.direction === 'above' ? current >= alert.target : current <= alert.target
}
