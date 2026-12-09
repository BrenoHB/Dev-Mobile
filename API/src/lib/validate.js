import { AppError } from '../errors/app-error.js'

// Validações comuns das rotas. Cada função devolve o valor limpo e, se ele for inválido,
// grava a mensagem em fields[key]. No fim, assertValid(fields) responde 400 com todos os erros.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const CURRENCY_PATTERN = /^[A-Z]{3}$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function asString(value) {
  return typeof value === 'string' ? value : ''
}

export function text(fields, key, value, { min = 1, max = Infinity, message, maxMessage = message }) {
  const result = asString(value).trim()
  if (result.length < min) fields[key] = message
  else if (result.length > max) fields[key] = maxMessage
  return result
}

export function email(fields, key, value) {
  const result = asString(value).trim().toLowerCase()
  if (!EMAIL_PATTERN.test(result) || result.length > 255) fields[key] = 'Informe um e-mail válido'
  return result
}

export function currencyCode(fields, key, value) {
  const result = asString(value).trim().toUpperCase()
  if (!CURRENCY_PATTERN.test(result)) fields[key] = 'Moeda inválida'
  return result
}

export function positiveNumber(fields, key, value, message = 'Informe um valor maior que zero') {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) fields[key] = message
  return value
}

export function oneOf(fields, key, value, options, message) {
  if (!options.includes(value)) fields[key] = message
  return value
}

export function isoDate(fields, key, value) {
  const result = asString(value)
  // new Date('2026-02-30') "corrige" para março; comparar de volta pega datas que não existem
  const isReal =
    DATE_PATTERN.test(result) && new Date(`${result}T00:00:00Z`).toISOString().startsWith(result)
  if (!isReal) fields[key] = 'Data inválida'
  return result
}

export function bool(fields, key, value) {
  if (typeof value !== 'boolean') fields[key] = 'Valor inválido'
  return value
}

export function assertValid(fields) {
  if (Object.keys(fields).length > 0) {
    throw new AppError('Dados inválidos', 400, fields)
  }
}

// Parâmetro :id das rotas
export function idParam(value) {
  const id = Number(value)
  if (!/^\d+$/.test(String(value)) || !Number.isSafeInteger(id) || id <= 0) {
    throw new AppError('Identificador inválido', 400)
  }
  return id
}
