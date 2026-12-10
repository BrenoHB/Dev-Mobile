import { assertValid, currencyCode, positiveNumber } from '../lib/validate.js'
import { buyCurrency, deposit, exchangeCurrency, getWallet } from '../services/wallet-service.js'

const MAX_DEPOSIT = 1000000

function money(fields, value) {
  const amount = typeof value === 'number' ? Math.round(value * 100) / 100 : value
  return positiveNumber(fields, 'amount', amount)
}

export async function showWalletController(req, res) {
  res.json(await getWallet(req.userId))
}

export async function depositController(req, res) {
  const fields = {}
  const amount = money(fields, req.body?.amount)
  if (!fields.amount && amount > MAX_DEPOSIT) fields.amount = 'O valor máximo por depósito é R$ 1.000.000,00'

  assertValid(fields)

  res.status(201).json(await deposit(req.userId, amount))
}

export async function purchaseController(req, res) {
  const body = req.body ?? {}
  const fields = {}
  const currency = currencyCode(fields, 'currency', body.currency)
  if (currency === 'BRL') fields.currency = 'Escolha uma moeda diferente do real'
  const amount = money(fields, body.amount)

  assertValid(fields)

  res.status(201).json(await buyCurrency(req.userId, { currency, amount }))
}

export async function exchangeController(req, res) {
  const body = req.body ?? {}
  const fields = {}
  const from = currencyCode(fields, 'from', body.from)
  if (from === 'BRL') fields.from = 'Escolha uma moeda diferente do real'
  const to = currencyCode(fields, 'to', body.to)
  if (!fields.to && to === from) fields.to = 'Escolha moedas diferentes'
  const amount = money(fields, body.amount)

  assertValid(fields)

  res.status(201).json(await exchangeCurrency(req.userId, { from, to, amount }))
}
