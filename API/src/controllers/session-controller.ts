import { RequestHandler } from 'express'

import { AppError, FieldErrors } from '../errors/app-error'
import { asString } from '../lib/parse'
import { signIn } from '../services/session-service'
import { SignInInput } from '../types/user'

function parseSignInBody(body: unknown): SignInInput {
  const { email, password } = (body ?? {}) as Record<string, unknown>
  const input = {
    email: asString(email).trim().toLowerCase(),
    password: asString(password),
  }

  const fields: FieldErrors = {}
  if (!input.email) fields.email = 'Informe seu e-mail'
  if (!input.password) fields.password = 'Informe sua senha'

  if (Object.keys(fields).length > 0) {
    throw new AppError('Dados inválidos', 400, fields)
  }

  return input
}

export const createSessionController: RequestHandler = async (req, res) => {
  const session = await signIn(parseSignInBody(req.body))
  res.json(session)
}
