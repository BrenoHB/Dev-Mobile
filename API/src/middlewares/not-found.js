export function notFound(req, res) {
  res.status(404).json({ message: `Rota ${req.method} ${req.path} não encontrada` })
}
