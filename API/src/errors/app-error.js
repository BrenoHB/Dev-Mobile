// Erro esperado da aplicação: vira a resposta HTTP com o status e os erros por campo
export class AppError extends Error {
  constructor(message, statusCode = 400, fields) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.fields = fields
  }
}
