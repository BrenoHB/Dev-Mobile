import { AppError } from '../errors/app-error.js'
import { asString, assertValid, bool, email, text } from '../lib/validate.js'
import { createUser, findUserById, updateUser } from '../services/user-service.js'

const MIN_PASSWORD_LENGTH = 6
// O bcrypt ignora tudo depois de 72 bytes
const MAX_PASSWORD_BYTES = 72

const NAME_RULES = {
  min: 2,
  max: 100,
  message: 'Informe seu nome',
  maxMessage: 'O nome deve ter no máximo 100 caracteres',
}

function passwordError(password) {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres`
  }
  if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) {
    return `A senha deve ter no máximo ${MAX_PASSWORD_BYTES} caracteres`
  }
}

export async function createUserController(req, res) {
  const body = req.body ?? {}
  const fields = {}

  const name = text(fields, 'name', body.name, NAME_RULES)
  const userEmail = email(fields, 'email', body.email)
  const password = asString(body.password)

  const passwordMessage = passwordError(password)
  if (passwordMessage) fields.password = passwordMessage

  assertValid(fields)

  const user = await createUser({ name, email: userEmail, password })
  res.status(201).json(user)
}

export async function showCurrentUserController(req, res) {
  const user = await findUserById(req.userId)

  // Token válido de um usuário que foi apagado: trata como sessão inválida
  if (!user) throw new AppError('Sessão inválida ou expirada', 401)

  res.json(user)
}

// Cada campo é opcional; os que vierem seguem as mesmas regras do cadastro
export async function updateCurrentUserController(req, res) {
  const body = req.body ?? {}
  const fields = {}
  const changes = {}

  if (body.name !== undefined) changes.name = text(fields, 'name', body.name, NAME_RULES)
  if (body.email !== undefined) changes.email = email(fields, 'email', body.email)
  if (body.notificationsEnabled !== undefined) {
    changes.notificationsEnabled = bool(fields, 'notificationsEnabled', body.notificationsEnabled)
  }

  if (Object.keys(changes).length === 0) throw new AppError('Informe ao menos um campo', 400)
  assertValid(fields)

  res.json(await updateUser(req.userId, changes))
}
