import { AppError } from '../errors/app-error.js'
import { supabase } from '../lib/supabase.js'

const COLUMNS = 'id, moeda_origem, moeda_destino, valor_alvo, direcao, ativo, criado_em'
const DIRECTION_TO_DB = { above: 'acima', below: 'abaixo' }

// Linha da tabela alertas → JSON da API
function toAlert(row) {
  return {
    id: row.id,
    from: row.moeda_origem,
    to: row.moeda_destino,
    // O Postgres pode devolver numeric como texto
    target: Number(row.valor_alvo),
    direction: row.direcao === 'acima' ? 'above' : 'below',
    enabled: row.ativo,
    createdAt: row.criado_em,
  }
}

function alertNotFound() {
  return new AppError('Alerta não encontrado', 404)
}

export async function listAlerts(userId) {
  const { data, error } = await supabase
    .from('alertas')
    .select(COLUMNS)
    .eq('usuario_id', userId)
    .order('criado_em', { ascending: false })

  if (error) throw error
  return data.map(toAlert)
}

export async function createAlert(userId, { from, to, target, direction }) {
  const { data, error } = await supabase
    .from('alertas')
    .insert({
      usuario_id: userId,
      moeda_origem: from,
      moeda_destino: to,
      valor_alvo: target,
      direcao: DIRECTION_TO_DB[direction],
    })
    .select(COLUMNS)
    .single()

  if (error) throw error
  return toAlert(data)
}

// Os filtros por usuario_id impedem mexer no alerta de outra conta
export async function setAlertEnabled(userId, id, enabled) {
  const { data, error } = await supabase
    .from('alertas')
    .update({ ativo: enabled })
    .eq('id', id)
    .eq('usuario_id', userId)
    .select(COLUMNS)

  if (error) throw error
  if (data.length === 0) throw alertNotFound()
  return toAlert(data[0])
}

export async function deleteAlert(userId, id) {
  const { data, error } = await supabase
    .from('alertas')
    .delete()
    .eq('id', id)
    .eq('usuario_id', userId)
    .select('id')

  if (error) throw error
  if (data.length === 0) throw alertNotFound()
}
