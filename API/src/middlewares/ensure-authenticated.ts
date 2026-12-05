import { RequestHandler } from 'express'

import { AppError } from '../errors/app-error'
import { verifyToken } from '../lib/jwt'

// Exige o header "Authorization: Bearer <token>" e coloca o id do usuário em req.userId
export const ensureAuthenticated: RequestHandler = (req, _res, next) => {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? []

  if (scheme !== 'Bearer' || !token) {
    throw new AppError('Token de acesso não informado', 401)
  }

  try {
    req.userId = verifyToken(token)
  } catch {
    throw new AppError('Sessão inválida ou expirada', 401)
  }

  next()
}
