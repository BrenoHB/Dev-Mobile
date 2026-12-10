import { AppError } from '../errors/app-error.js'
import { supabase } from '../lib/supabase.js'
import { getCurrencies } from './currency-service.js'
import { createDiaryEntry } from './diary-service.js'

const round = value => Math.round(value * 100) / 100

const todayInBrazil = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())

export async function getWallet(userId) {
  const { data, error } = await supabase
    .from('carteira_movimentos')
    .select('tipo, valor_brl, moeda_codigo, quantidade')
    .eq('usuario_id', userId)

  if (error) throw error

  let balance = 0
  const amounts = {}
  for (const row of data) {
    const sign = row.tipo === 'compra' ? -1 : 1
    balance += sign * Number(row.valor_brl)
    if (row.moeda_codigo) amounts[row.moeda_codigo] = (amounts[row.moeda_codigo] ?? 0) - sign * Number(row.quantidade)
  }

  const holdings = Object.keys(amounts)
    .sort()
    .map(currency => ({ currency, amount: round(amounts[currency]) }))
    .filter(holding => holding.amount > 0)

  return { balance: round(balance), holdings }
}

async function insertMovements(rows) {
  const { error } = await supabase.from('carteira_movimentos').insert(rows)
  if (error) throw error
}

// O movimento já valeu; se o diário falhar, só registra o erro
function addToDiary(userId, row) {
  return createDiaryEntry(userId, {
    type: row.tipo === 'venda' ? 'sell' : 'buy',
    currency: row.moeda_codigo,
    amount: row.quantidade,
    rate: row.taxa,
    description: 'Conversão Exchanger',
    date: todayInBrazil(),
    origin: 'carteira',
  }).catch(error => console.error(error))
}

function findRate(currencies, code, field) {
  const quote = currencies.find(item => item.code === code)
  if (!quote) throw new AppError('Dados inválidos', 400, { [field]: 'Moeda não disponível' })
  return quote.rate
}

const tooLow = () => new AppError('Dados inválidos', 400, { amount: 'Valor muito baixo para essa moeda' })

export async function deposit(userId, amount) {
  await insertMovements({ usuario_id: userId, tipo: 'deposito', valor_brl: amount })
  return getWallet(userId)
}

export async function buyCurrency(userId, { currency, amount }) {
  const { currencies } = await getCurrencies()
  const rate = findRate(currencies, currency, 'currency')
  const quantity = round(amount / rate)
  if (quantity <= 0) throw tooLow()

  const { balance } = await getWallet(userId)
  if (amount > balance) throw new AppError('Saldo insuficiente', 400)

  const row = { usuario_id: userId, tipo: 'compra', valor_brl: amount, moeda_codigo: currency, quantidade: quantity, taxa: rate }
  await insertMovements(row)
  await addToDiary(userId, row)
  return getWallet(userId)
}

export async function exchangeCurrency(userId, { from, to, amount }) {
  const { currencies } = await getCurrencies()
  const fromRate = findRate(currencies, from, 'from')
  const toRate = findRate(currencies, to, 'to')
  const value = round(amount * fromRate)
  const quantity = round((amount * fromRate) / toRate)
  if (value <= 0 || quantity <= 0) throw tooLow()

  const { holdings } = await getWallet(userId)
  const held = holdings.find(holding => holding.currency === from)?.amount ?? 0
  if (amount > held) throw new AppError(`Saldo insuficiente em ${from}`, 400)

  const rows = [{ usuario_id: userId, tipo: 'venda', valor_brl: value, moeda_codigo: from, quantidade: amount, taxa: fromRate }]
  if (to !== 'BRL') {
    rows.push({ usuario_id: userId, tipo: 'compra', valor_brl: value, moeda_codigo: to, quantidade: quantity, taxa: toRate })
  }

  await insertMovements(rows)
  for (const row of rows) await addToDiary(userId, row)
  return getWallet(userId)
}
