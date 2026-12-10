import { AppError } from '../errors/app-error.js'
import { supabase } from '../lib/supabase.js'

const COLUMNS = 'id, tipo, moeda_codigo, moeda_base, valor, taxa, descricao, data_troca, criado_em'
const TYPE_TO_DB = { buy: 'compra', sell: 'venda' }

// Linha da tabela trocas → JSON da API
function toEntry(row) {
  return {
    id: row.id,
    type: row.tipo === 'compra' ? 'buy' : 'sell',
    currency: row.moeda_codigo,
    baseCurrency: row.moeda_base,
    // O Postgres pode devolver numeric como texto
    amount: Number(row.valor),
    rate: Number(row.taxa),
    description: row.descricao,
    date: row.data_troca,
    createdAt: row.criado_em,
  }
}

export async function listDiary(userId) {
  const { data, error } = await supabase
    .from('trocas')
    .select(COLUMNS)
    .eq('usuario_id', userId)
    .order('data_troca', { ascending: false })
    .order('id', { ascending: false })

  if (error) throw error
  return data.map(toEntry)
}

export async function createDiaryEntry(userId, { type, currency, amount, rate, description, date, origin = 'diario' }) {
  const { data, error } = await supabase
    .from('trocas')
    .insert({
      usuario_id: userId,
      tipo: TYPE_TO_DB[type],
      moeda_codigo: currency,
      valor: amount,
      taxa: rate,
      descricao: description,
      data_troca: date,
      origem: origin,
    })
    .select(COLUMNS)
    .single()

  if (error) throw error
  return toEntry(data)
}

// O filtro por usuario_id impede apagar a troca de outra conta
export async function deleteDiaryEntry(userId, id) {
  const { data, error } = await supabase
    .from('trocas')
    .delete()
    .eq('id', id)
    .eq('usuario_id', userId)
    .select('id')

  if (error) throw error
  if (data.length === 0) throw new AppError('Registro não encontrado', 404)
}
