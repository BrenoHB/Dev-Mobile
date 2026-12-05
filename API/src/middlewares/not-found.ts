import { RequestHandler } from 'express'

export const notFound: RequestHandler = (req, res) => {
  res.status(404).json({ message: `Rota ${req.method} ${req.path} não encontrada` })
}
