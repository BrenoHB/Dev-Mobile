import { assertValid, currencyCode, isoDate, oneOf } from '../lib/validate.js'
import { PERIOD_OPTIONS, getCurrencies, getHistory, getRateOn } from '../services/currency-service.js'

export async function listCurrenciesController(_req, res) {
  res.json(await getCurrencies())
}

export async function rateHistoryController(req, res) {
  const fields = {}

  const from = currencyCode(fields, 'from', req.query.from)
  const to = currencyCode(fields, 'to', req.query.to)
  const period = oneOf(fields, 'period', req.query.period, PERIOD_OPTIONS, 'Período inválido')
  if (!fields.to && from === to) fields.to = 'Escolha moedas diferentes'

  assertValid(fields)

  res.json(await getHistory({ from, to, period }))
}

export async function rateOnDateController(req, res) {
  const fields = {}

  const currency = currencyCode(fields, 'currency', req.query.currency)
  if (currency === 'BRL') fields.currency = 'Escolha uma moeda diferente do real'
  const date = isoDate(fields, 'date', req.query.date)

  assertValid(fields)

  res.json(await getRateOn({ currency, date }))
}
