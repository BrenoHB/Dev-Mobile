import { supabase } from '../lib/supabase.js'

export const DEFAULT_FAVORITES = ['USD', 'EUR', 'GBP', 'JPY']

// Grava com 1 ms de diferença entre elas para a lista sair nesta mesma ordem
export async function addDefaultFavorites(userId) {
  const now = Date.now()
  const rows = DEFAULT_FAVORITES.map((code, index) => ({
    usuario_id: userId,
    moeda_codigo: code,
    criado_em: new Date(now + index).toISOString(),
  }))

  const { error } = await supabase.from('moedas_favoritas').insert(rows)
  if (error) throw error
}

export async function listFavorites(userId) {
  const { data, error } = await supabase
    .from('moedas_favoritas')
    .select('moeda_codigo')
    .eq('usuario_id', userId)
    .order('criado_em', { ascending: true })

  if (error) throw error
  return data.map((row) => row.moeda_codigo)
}

// Adicionar uma moeda que já é favorita não dá erro
export async function addFavorite(userId, code) {
  const { error } = await supabase
    .from('moedas_favoritas')
    .upsert(
      { usuario_id: userId, moeda_codigo: code },
      { onConflict: 'usuario_id,moeda_codigo', ignoreDuplicates: true },
    )

  if (error) throw error
  return listFavorites(userId)
}

export async function removeFavorite(userId, code) {
  const { error } = await supabase
    .from('moedas_favoritas')
    .delete()
    .eq('usuario_id', userId)
    .eq('moeda_codigo', code)

  if (error) throw error
  return listFavorites(userId)
}
