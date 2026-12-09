import { RequestHandler } from 'express'

import { AppError, FieldErrors } from '../errors/app-error'
import { asString } from '../lib/parse'
import { createUser, findUserById } from '../services/user-service'
import { CreateUserInput } from '../types/user'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 6
// O bcrypt ignora tudo depois de 72 bytes
const MAX_PASSWORD_BYTES = 72

function parseCreateUserBody(body: unknown): CreateUserInput {
  const { name, email, password } = (body ?? {}) as Record<string, unknown>
  const input = {
    name: asString(name).trim(),
    email: asString(email).trim().toLowerCase(),
    password: asString(password),
  }

  const fields: FieldErrors = {}

  if (input.name.length < 2) fields.name = 'Informe seu nome'
  else if (input.name.length > 100) fields.name = 'O nome deve ter no máximo 100 caracteres'

  if (!EMAIL_PATTERN.test(input.email) || input.email.length > 255) {
    fields.email = 'Informe um e-mail válido'
  }

  if (input.password.length < MIN_PASSWORD_LENGTH) {
    fields.password = `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres`
  } else if (Buffer.byteLength(input.password) > MAX_PASSWORD_BYTES) {
    fields.password = `A senha deve ter no máximo ${MAX_PASSWORD_BYTES} caracteres`
  }

  if (Object.keys(fields).length > 0) {
    throw new AppError('Dados inválidos', 400, fields)
  }

  return input
}

export const createUserController: RequestHandler = async (req, res) => {
  const user = await createUser(parseCreateUserBody(req.body))
  res.status(201).json(user)
}

export const showCurrentUserController: RequestHandler = async (req, res) => {
  const user = await findUserById(req.userId!)

  // Token válido de um usuário que foi apagado: trata como sessão inválida
  if (!user) throw new AppError('Sessão inválida ou expirada', 401)

  res.json(user)
}
