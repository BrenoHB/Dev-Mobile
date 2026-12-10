// Cliente da Frankfurter (cotações gratuitas, sem chave).
export const FRANKFURTER_URL = 'https://api.frankfurter.dev/v2'

const TIMEOUT_MS = 8000

async function getJson(path, params) {
  const query = params ? `?${new URLSearchParams(params)}` : ''
  const response = await fetch(`${FRANKFURTER_URL}${path}${query}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`Frankfurter respondeu ${response.status} em ${path}`)
  return response.json()
}

// Quanto 1 real vale em cada moeda (a data pode variar de moeda para moeda)
export async function fetchLatestFromBRL() {
  const rates = await getJson('/rates', { base: 'BRL' })
  return rates.map(({ quote, rate, date }) => ({ quote, rate, date }))
}

export async function fetchSeries({ base, quote, from, weekly }) {
  const params = { base, quotes: quote, from }
  if (weekly) params.group = 'week'
  const rates = await getJson('/rates', params)
  return rates.map(({ date, rate }) => ({ date, rate }))
}

export async function fetchRateOn({ base, quote, date }) {
  const [found] = await getJson('/rates', { base, quotes: quote, date })
  return found ? { date: found.date, rate: found.rate } : null
}
