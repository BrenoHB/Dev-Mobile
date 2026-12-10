import { assertValid, bool, currencyCode, idParam, oneOf, positiveNumber } from '../lib/validate.js'
import { createAlert, deleteAlert, listAlerts, setAlertEnabled } from '../services/alert-service.js'

export async function listAlertsController(req, res) {
  res.json(await listAlerts(req.userId))
}

export async function createAlertController(req, res) {
  const body = req.body ?? {}
  const fields = {}

  const from = currencyCode(fields, 'from', body.from)
  const to = currencyCode(fields, 'to', body.to)
  if (!fields.to && from === to) fields.to = 'Escolha moedas diferentes'
  const target = positiveNumber(fields, 'target', body.target)
  const direction = oneOf(fields, 'direction', body.direction, ['above', 'below'], 'Direção inválida')

  assertValid(fields)

  const alert = await createAlert(req.userId, { from, to, target, direction })
  res.status(201).json(alert)
}

// Só liga e desliga o alerta
export async function updateAlertController(req, res) {
  const id = idParam(req.params.id)
  const fields = {}
  const enabled = bool(fields, 'enabled', req.body?.enabled)
  assertValid(fields)

  res.json(await setAlertEnabled(req.userId, id, enabled))
}

export async function deleteAlertController(req, res) {
  await deleteAlert(req.userId, idParam(req.params.id))
  res.status(204).end()
}
