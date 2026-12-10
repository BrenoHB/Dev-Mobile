import { assertValid, currencyCode, idParam, oneOf, positiveNumber, text } from '../lib/validate.js'
import {
  addTripExpense,
  createTrip,
  deleteTrip,
  deleteTripExpense,
  getTrip,
  listTrips,
} from '../services/trip-service.js'

// As mesmas categorias da tabela despesas_viagem
const CATEGORIES = ['Estadia', 'Alimentação', 'Locomoção', 'Compras']

export async function listTripsController(req, res) {
  res.json(await listTrips(req.userId))
}

export async function showTripController(req, res) {
  res.json(await getTrip(req.userId, idParam(req.params.id)))
}

export async function createTripController(req, res) {
  const body = req.body ?? {}
  const fields = {}

  const name = text(fields, 'name', body.name, {
    max: 60,
    message: 'Informe o nome da viagem',
    maxMessage: 'O nome da viagem deve ter no máximo 60 caracteres',
  })
  const currency = currencyCode(fields, 'currency', body.currency)
  if (currency === 'BRL') fields.currency = 'Escolha uma moeda diferente do real'
  const budget = positiveNumber(fields, 'budget', body.budget)

  assertValid(fields)

  res.status(201).json(await createTrip(req.userId, { name, currency, budget }))
}

export async function deleteTripController(req, res) {
  await deleteTrip(req.userId, idParam(req.params.id))
  res.status(204).end()
}

export async function addTripExpenseController(req, res) {
  const tripId = idParam(req.params.id)
  const body = req.body ?? {}
  const fields = {}

  const title = text(fields, 'title', body.title, {
    max: 60,
    message: 'Informe o nome da despesa',
    maxMessage: 'O nome da despesa deve ter no máximo 60 caracteres',
  })
  const category = oneOf(fields, 'category', body.category, CATEGORIES, 'Categoria inválida')
  const amount = positiveNumber(fields, 'amount', body.amount)

  assertValid(fields)

  res.status(201).json(await addTripExpense(req.userId, tripId, { title, category, amount }))
}

export async function deleteTripExpenseController(req, res) {
  await deleteTripExpense(req.userId, idParam(req.params.id), idParam(req.params.expenseId))
  res.status(204).end()
}
