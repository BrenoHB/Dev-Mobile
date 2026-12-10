import { assertValid, currencyCode, idParam, isoDate, oneOf, positiveNumber, text } from '../lib/validate.js'
import { createDiaryEntry, deleteDiaryEntry, listDiary } from '../services/diary-service.js'

export async function listDiaryController(req, res) {
  res.json(await listDiary(req.userId))
}

export async function createDiaryController(req, res) {
  const body = req.body ?? {}
  const fields = {}

  const type = oneOf(fields, 'type', body.type, ['buy', 'sell'], 'Escolha compra ou venda')
  const currency = currencyCode(fields, 'currency', body.currency)
  if (currency === 'BRL') fields.currency = 'Escolha uma moeda diferente do real'
  const amount = positiveNumber(fields, 'amount', body.amount)
  const rate = positiveNumber(fields, 'rate', body.rate)
  const description = text(fields, 'description', body.description, {
    max: 120,
    message: 'Informe a descrição',
    maxMessage: 'A descrição deve ter no máximo 120 caracteres',
  })
  const date = isoDate(fields, 'date', body.date)

  assertValid(fields)

  const entry = await createDiaryEntry(req.userId, { type, currency, amount, rate, description, date })
  res.status(201).json(entry)
}

export async function deleteDiaryController(req, res) {
  await deleteDiaryEntry(req.userId, idParam(req.params.id))
  res.status(204).end()
}
