import { asString, assertValid, text } from '../lib/validate.js'
import { signIn } from '../services/session-service.js'

export async function createSessionController(req, res) {
  const body = req.body ?? {}
  const fields = {}

  const email = text(fields, 'email', body.email, { message: 'Informe seu e-mail' }).toLowerCase()
  // A senha não passa por trim: espaços fazem parte dela
  const password = asString(body.password)
  if (!password) fields.password = 'Informe sua senha'

  assertValid(fields)

  const session = await signIn({ email, password })
  res.json(session)
}
