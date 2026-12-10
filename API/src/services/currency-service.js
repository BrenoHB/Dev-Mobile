import { AppError } from '../errors/app-error.js'
import { createCache } from '../lib/cache.js'
import { currencyMeta } from '../lib/currency-meta.js'
import { FIAT_CODES } from '../lib/fiat-codes.js'
import { fetchLatestFromBRL, fetchRateOn, fetchSeries } from '../lib/frankfurter.js'

const HOUR = 60 * 60 * 1000
const FIAT = new Set(FIAT_CODES)

// Quanto cada período do gráfico volta no tempo
const PERIODS = {
  '7D': (date) => date.setUTCDate(date.getUTCDate() - 7),
  '30D': (date) => date.setUTCDate(date.getUTCDate() - 30),
  '6M': (date) => date.setUTCMonth(date.getUTCMonth() - 6),
  '1A': (date) => date.setUTCFullYear(date.getUTCFullYear() - 1),
}
export const PERIOD_OPTIONS = Object.keys(PERIODS)

// Nos períodos longos a Frankfurter agrupa por semana: menos pontos no gráfico
const WEEKLY_PERIODS = ['6M', '1A']

let cache = createCache()

// Só para os testes começarem sem nada guardado
export function clearCurrencyCache() {
  cache = createCache()
}

async function cached(key, ttlMs, loader) {
  try {
    return await cache.get(key, ttlMs, loader)
  } catch (error) {
    console.error(error)
    throw new AppError('Não foi possível obter as cotações agora', 502)
  }
}

function todayUTC() {
  return new Date().toISOString().slice(0, 10)
}

export function periodStart(period, today) {
  const date = new Date(`${today}T00:00:00Z`)
  PERIODS[period](date)
  return date.toISOString().slice(0, 10)
}

// rate = quanto 1 unidade da moeda vale em reais
export async function getCurrencies() {
  const latest = await cached('latest', HOUR, fetchLatestFromBRL)
  const quoted = latest.filter((item) => FIAT.has(item.quote) && item.quote !== 'BRL')
  const updatedAt = quoted.reduce((newest, item) => (item.date > newest ? item.date : newest), '')

  const currencies = quoted.map(({ quote, rate, date }) => ({
    code: quote,
    ...currencyMeta(quote),
    rate: 1 / rate,
    rateDate: date,
  }))
  currencies.push({ code: 'BRL', ...currencyMeta('BRL'), rate: 1, rateDate: updatedAt })
  currencies.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

  return { updatedAt, currencies }
}

// points[].rate = quanto 1 unidade de "to" vale em "from" (ex.: 1 USD = 5,43 BRL)
export async function getHistory({ from, to, period }) {
  const today = todayUTC()
  const points = await cached(`history:${from}:${to}:${period}:${today}`, 6 * HOUR, () =>
    fetchSeries({
      base: to,
      quote: from,
      from: periodStart(period, today),
      weekly: WEEKLY_PERIODS.includes(period),
    }),
  )
  return { from, to, period, points }
}

// rate = quanto 1 unidade da moeda valia em reais naquele dia
export async function getRateOn({ currency, date }) {
  const found = await cached(`day:${currency}:${date}`, 6 * HOUR, () =>
    fetchRateOn({ base: currency, quote: 'BRL', date }),
  )
  if (!found) throw new AppError('Sem cotação para essa data', 404)
  return { currency, ...found }
}
