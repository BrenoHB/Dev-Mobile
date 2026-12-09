import { AppError } from '../errors/app-error.js'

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

  console.error(error)
  res.status(500).json({ message: 'Erro interno do servidor' })
}
