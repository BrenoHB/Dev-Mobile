import { Router } from 'express'

import {
  createAlertController,
  deleteAlertController,
  listAlertsController,
  updateAlertController,
} from '../controllers/alert-controller.js'
import {
  listCurrenciesController,
  rateHistoryController,
  rateOnDateController,
} from '../controllers/currency-controller.js'
import {
  createDiaryController,
  deleteDiaryController,
  listDiaryController,
} from '../controllers/diary-controller.js'
import {
  addFavoriteController,
  listFavoritesController,
  removeFavoriteController,
} from '../controllers/favorite-controller.js'
import { createSessionController } from '../controllers/session-controller.js'
import {
  addTripExpenseController,
  createTripController,
  deleteTripController,
  deleteTripExpenseController,
  listTripsController,
  showTripController,
} from '../controllers/trip-controller.js'
import {
  createUserController,
  showCurrentUserController,
  updateCurrentUserController,
} from '../controllers/user-controller.js'
import {
  depositController,
  exchangeController,
  purchaseController,
  showWalletController,
} from '../controllers/wallet-controller.js'
import { ensureAuthenticated } from '../middlewares/ensure-authenticated.js'

export const routes = Router()

routes.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

routes.post('/users', createUserController)
routes.post('/sessions', createSessionController)

// Cotações (públicas)
routes.get('/currencies', listCurrenciesController)
routes.get('/rates/history', rateHistoryController)
routes.get('/rates/day', rateOnDateController)

// Rotas abaixo exigem login (header Authorization: Bearer <token>)
routes.get('/users/me', ensureAuthenticated, showCurrentUserController)
routes.patch('/users/me', ensureAuthenticated, updateCurrentUserController)

routes.get('/favorites', ensureAuthenticated, listFavoritesController)
routes.put('/favorites/:code', ensureAuthenticated, addFavoriteController)
routes.delete('/favorites/:code', ensureAuthenticated, removeFavoriteController)

routes.get('/diary', ensureAuthenticated, listDiaryController)
routes.post('/diary', ensureAuthenticated, createDiaryController)
routes.delete('/diary/:id', ensureAuthenticated, deleteDiaryController)

routes.get('/alerts', ensureAuthenticated, listAlertsController)
routes.post('/alerts', ensureAuthenticated, createAlertController)
routes.patch('/alerts/:id', ensureAuthenticated, updateAlertController)
routes.delete('/alerts/:id', ensureAuthenticated, deleteAlertController)

routes.get('/trips', ensureAuthenticated, listTripsController)
routes.post('/trips', ensureAuthenticated, createTripController)
routes.get('/trips/:id', ensureAuthenticated, showTripController)
routes.delete('/trips/:id', ensureAuthenticated, deleteTripController)
routes.post('/trips/:id/expenses', ensureAuthenticated, addTripExpenseController)
routes.delete('/trips/:id/expenses/:expenseId', ensureAuthenticated, deleteTripExpenseController)

routes.get('/wallet', ensureAuthenticated, showWalletController)
routes.post('/wallet/deposits', ensureAuthenticated, depositController)
routes.post('/wallet/purchases', ensureAuthenticated, purchaseController)
routes.post('/wallet/exchanges', ensureAuthenticated, exchangeController)
