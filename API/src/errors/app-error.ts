export type FieldErrors = Record<string, string>

export class AppError extends Error {
  readonly statusCode: number
  readonly fields?: FieldErrors

  constructor(message: string, statusCode = 400, fields?: FieldErrors) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.fields = fields
  }
}
