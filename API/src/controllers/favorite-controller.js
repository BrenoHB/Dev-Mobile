import { assertValid, currencyCode } from '../lib/validate.js'
import { addFavorite, listFavorites, removeFavorite } from '../services/favorite-service.js'

// Parâmetro :code da rota (aceita minúsculas: "usd" vira "USD")
function codeParam(value) {
  const fields = {}
  const code = currencyCode(fields, 'code', value)
  assertValid(fields)
  return code
}

export async function listFavoritesController(req, res) {
  res.json(await listFavorites(req.userId))
}

export async function addFavoriteController(req, res) {
  res.json(await addFavorite(req.userId, codeParam(req.params.code)))
}

export async function removeFavoriteController(req, res) {
  res.json(await removeFavorite(req.userId, codeParam(req.params.code)))
}
