import bcrypt from 'bcryptjs'

import { AppError } from '../errors/app-error'
import { supabase } from '../lib/supabase'
import { CreateUserInput, User } from '../types/user'

export const SALT_ROUNDS = 10
const UNIQUE_VIOLATION = '23505'
const PUBLIC_COLUMNS = 'id, nome, email, criado_em'

export type UsuarioRow = {
  id: number
  nome: string
  email: string
  criado_em: string
}

export function toUser(row: UsuarioRow): User {
  return {
    id: row.id,
    name: row.nome,
    email: row.email,
    createdAt: row.criado_em,
  }
}

function emailTaken() {
  const message = 'Este e-mail já está cadastrado'
  return new AppError(message, 409, { email: message })
}

export async function createUser({ name, email, password }: CreateUserInput): Promise<User> {
  const { data: existing, error: findError } = await supabase
    .from('usuarios')
    .select('id')
    .eq('email', email)
    .limit(1)

  if (findError) throw findError
  if (existing.length > 0) throw emailTaken()

  const senha = await bcrypt.hash(password, SALT_ROUNDS)

  const { data, error } = await supabase
    .from('usuarios')
    .insert({ nome: name, email, senha })
    .select(PUBLIC_COLUMNS)
    .single<UsuarioRow>()

  // Cobre o caso de dois cadastros simultâneos com o mesmo e-mail (exige UNIQUE na coluna)
  if (error?.code === UNIQUE_VIOLATION) throw emailTaken()
  if (error) throw error

  return toUser(data)
}

export async function findUserById(id: number): Promise<User | null> {
  const { data, error } = await supabase
    .from('usuarios')
    .select(PUBLIC_COLUMNS)
    .eq('id', id)
    .maybeSingle<UsuarioRow>()

  if (error) throw error

  return data ? toUser(data) : null
}
