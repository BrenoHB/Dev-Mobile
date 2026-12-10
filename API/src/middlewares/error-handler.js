import { AppError } from '../errors/app-error.js'

// Erro do Postgres quando o número não cabe na coluna (ex.: valor com 15 dígitos)
const NUMERIC_OVERFLOW = '22003'

// O Express só trata como middleware de erro quando a função declara os 4 parâmetros
export function errorHandler(error, _req, res, _next) {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ message: error.message, fields: error.fields })
    return
  }

  // Corpo da requisição com JSON malformado (lançado pelo express.json)
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ message: 'JSON inválido' })
    return
  }

  if (error?.code === NUMERIC_OVERFLOW) {
    res.status(400).json({ message: 'Valor muito alto' })
    return
  }

  console.error(error)
  res.status(500).json({ message: 'Erro interno do servidor' })
}
