import bcrypt from 'bcryptjs'

import { AppError } from '../errors/app-error.js'
import { signToken } from '../lib/jwt.js'
import { supabase } from '../lib/supabase.js'
import { PUBLIC_COLUMNS, SALT_ROUNDS, toUser } from './user-service.js'

// Usado quando o e-mail não existe, para a resposta demorar o mesmo que uma senha errada
// e não revelar quais e-mails estão cadastrados
const DUMMY_HASH = bcrypt.hashSync('senha-inexistente', SALT_ROUNDS)

export async function signIn({ email, password }) {
  const { data, error } = await supabase
    .from('usuarios')
    .select(`${PUBLIC_COLUMNS}, senha`)
    .eq('email', email)
    .maybeSingle()

  if (error) throw error

  const passwordMatches = await bcrypt.compare(password, data?.senha ?? DUMMY_HASH)
  if (!data || !passwordMatches) throw new AppError('E-mail ou senha incorretos', 401)

  return {
    token: signToken(data.id),
    user: toUser(data),
  }
}
