import { Router } from 'express'

import { createSessionController } from '../controllers/session-controller'
import { createUserController, showCurrentUserController } from '../controllers/user-controller'
import { ensureAuthenticated } from '../middlewares/ensure-authenticated'

export const routes = Router()

routes.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

routes.post('/users', createUserController)
routes.post('/sessions', createSessionController)

// Rotas abaixo exigem login (header Authorization: Bearer <token>)
routes.get('/users/me', ensureAuthenticated, showCurrentUserController)
