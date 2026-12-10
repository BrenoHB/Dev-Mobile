import bcrypt from 'bcryptjs'

import { AppError } from '../errors/app-error.js'
import { supabase } from '../lib/supabase.js'
import { addDefaultFavorites } from './favorite-service.js'

export const SALT_ROUNDS = 10
const UNIQUE_VIOLATION = '23505'
export const PUBLIC_COLUMNS = 'id, nome, email, criado_em, notificacoes_ativas'

// Linha da tabela usuarios → JSON da API
export function toUser(row) {
  return {
    id: row.id,
    name: row.nome,
    email: row.email,
    createdAt: row.criado_em,
    notificationsEnabled: row.notificacoes_ativas,
  }
}

function emailTaken() {
  const message = 'Este e-mail já está cadastrado'
  return new AppError(message, 409, { email: message })
}

// Na edição de perfil, o próprio e-mail da conta (exceptUserId) não conta como repetido
async function assertEmailAvailable(email, exceptUserId) {
  let query = supabase.from('usuarios').select('id').eq('email', email)
  if (exceptUserId) query = query.neq('id', exceptUserId)

  const { data, error } = await query.limit(1)
  if (error) throw error
  if (data.length > 0) throw emailTaken()
}

export async function createUser({ name, email, password }) {
  await assertEmailAvailable(email)

  const senha = await bcrypt.hash(password, SALT_ROUNDS)

  const { data, error } = await supabase
    .from('usuarios')
    .insert({ nome: name, email, senha })
    .select(PUBLIC_COLUMNS)
    .single()

  // Cobre o caso de dois cadastros simultâneos com o mesmo e-mail (exige UNIQUE na coluna)
  if (error?.code === UNIQUE_VIOLATION) throw emailTaken()
  if (error) throw error

  // As favoritas são um extra: se falharem, a conta já foi criada e continua valendo
  try {
    await addDefaultFavorites(data.id)
  } catch (favoritesError) {
    console.error(favoritesError)
  }

  return toUser(data)
}

export async function findUserById(id) {
  const { data, error } = await supabase
    .from('usuarios')
    .select(PUBLIC_COLUMNS)
    .eq('id', id)
    .maybeSingle()

  if (error) throw error

  return data ? toUser(data) : null
}

// Só altera os campos informados (undefined = não mexer)
export async function updateUser(id, { name, email, notificationsEnabled }) {
  if (email !== undefined) await assertEmailAvailable(email, id)

  const changes = {}
  if (name !== undefined) changes.nome = name
  if (email !== undefined) changes.email = email
  if (notificationsEnabled !== undefined) changes.notificacoes_ativas = notificationsEnabled

  const { data, error } = await supabase
    .from('usuarios')
    .update(changes)
    .eq('id', id)
    .select(PUBLIC_COLUMNS)
    .maybeSingle()

  if (error?.code === UNIQUE_VIOLATION) throw emailTaken()
  if (error) throw error
  // Token válido de um usuário que foi apagado: trata como sessão inválida
  if (!data) throw new AppError('Sessão inválida ou expirada', 401)

  return toUser(data)
}
