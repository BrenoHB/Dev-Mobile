import jwt, { SignOptions } from 'jsonwebtoken'

import { env } from '../config/env'

if (!env.jwtSecret) {
  throw new Error('Defina JWT_SECRET no arquivo .env')
}

export function signToken(userId: number) {
  return jwt.sign({}, env.jwtSecret, {
    algorithm: 'HS256',
    subject: String(userId),
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  })
}

// Lança erro se o token for inválido, adulterado ou estiver expirado
export function verifyToken(token: string) {
  const payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] })
  const userId = Number(typeof payload === 'string' ? NaN : payload.sub)

  if (!Number.isInteger(userId)) {
    throw new Error('Token sem usuário válido')
  }

  return userId
}
