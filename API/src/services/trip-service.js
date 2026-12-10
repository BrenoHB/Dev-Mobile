import { AppError } from '../errors/app-error.js'
import { supabase } from '../lib/supabase.js'

const TRIP_COLUMNS = 'id, nome, moeda_codigo, orcamento, criado_em'
const EXPENSE_COLUMNS = 'id, titulo, categoria, valor, criado_em'

// Linhas do banco → JSON da API (o Postgres pode devolver numeric como texto)
function toExpense(row) {
  return {
    id: row.id,
    title: row.titulo,
    category: row.categoria,
    amount: Number(row.valor),
    createdAt: row.criado_em,
  }
}

function toTrip(row, expenses) {
  return {
    id: row.id,
    name: row.nome,
    currency: row.moeda_codigo,
    budget: Number(row.orcamento),
    createdAt: row.criado_em,
    expenses: expenses.map(toExpense),
  }
}

function tripNotFound() {
  return new AppError('Viagem não encontrada', 404)
}

async function findTrip(userId, id) {
  const { data, error } = await supabase
    .from('viagens')
    .select(TRIP_COLUMNS)
    .eq('id', id)
    .eq('usuario_id', userId)
    .maybeSingle()

  if (error) throw error
  if (!data) throw tripNotFound()
  return data
}

export async function listTrips(userId) {
  const { data, error } = await supabase
    .from('viagens')
    .select(`${TRIP_COLUMNS}, despesas_viagem(valor)`)
    .eq('usuario_id', userId)
    .order('criado_em', { ascending: false })

  if (error) throw error
  return data.map(row => ({
    id: row.id,
    name: row.nome,
    currency: row.moeda_codigo,
    budget: Number(row.orcamento),
    spent: row.despesas_viagem.reduce((total, expense) => total + Number(expense.valor), 0),
    expenseCount: row.despesas_viagem.length,
    createdAt: row.criado_em,
  }))
}

export async function getTrip(userId, id) {
  const trip = await findTrip(userId, id)

  const { data, error } = await supabase
    .from('despesas_viagem')
    .select(EXPENSE_COLUMNS)
    .eq('viagem_id', trip.id)
    .order('criado_em', { ascending: false })

  if (error) throw error
  return toTrip(trip, data)
}

export async function createTrip(userId, { name, currency, budget }) {
  const { data, error } = await supabase
    .from('viagens')
    .insert({ usuario_id: userId, nome: name, moeda_codigo: currency, orcamento: budget })
    .select(TRIP_COLUMNS)
    .single()

  if (error) throw error
  return toTrip(data, [])
}

// As despesas saem junto pelo on delete cascade
export async function deleteTrip(userId, id) {
  const { data, error } = await supabase
    .from('viagens')
    .delete()
    .eq('id', id)
    .eq('usuario_id', userId)
    .select('id')

  if (error) throw error
  if (data.length === 0) throw tripNotFound()
}

export async function addTripExpense(userId, tripId, { title, category, amount }) {
  const trip = await findTrip(userId, tripId)

  const { data, error } = await supabase
    .from('despesas_viagem')
    .insert({ viagem_id: trip.id, titulo: title, categoria: category, valor: amount })
    .select(EXPENSE_COLUMNS)
    .single()

  if (error) throw error
  return toExpense(data)
}

export async function deleteTripExpense(userId, tripId, expenseId) {
  const trip = await findTrip(userId, tripId)

  const { data, error } = await supabase
    .from('despesas_viagem')
    .delete()
    .eq('id', expenseId)
    .eq('viagem_id', trip.id)
    .select('id')

  if (error) throw error
  if (data.length === 0) throw new AppError('Despesa não encontrada', 404)
}
