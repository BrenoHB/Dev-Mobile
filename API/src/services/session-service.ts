import bcrypt from 'bcryptjs'

import { AppError } from '../errors/app-error'
import { signToken } from '../lib/jwt'
import { supabase } from '../lib/supabase'
import { Session, SignInInput } from '../types/user'
import { SALT_ROUNDS, UsuarioRow, toUser } from './user-service'

// Usado quando o e-mail não existe, para a resposta demorar o mesmo que uma senha errada
// e não revelar quais e-mails estão cadastrados
const DUMMY_HASH = bcrypt.hashSync('senha-inexistente', SALT_ROUNDS)

function invalidCredentials() {
  return new AppError('E-mail ou senha incorretos', 401)
}

export async function signIn({ email, password }: SignInInput): Promise<Session> {
  const { data, error } = await supabase
    .from('usuarios')
    .select('id, nome, email, criado_em, senha')
    .eq('email', email)
    .maybeSingle<UsuarioRow & { senha: string }>()

  if (error) throw error

  const passwordMatches = await bcrypt.compare(password, data?.senha ?? DUMMY_HASH)
  if (!data || !passwordMatches) throw invalidCredentials()

  return {
    token: signToken(data.id),
    user: toUser(data),
  }
}
