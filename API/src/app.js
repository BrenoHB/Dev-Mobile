import cors from 'cors'
import express from 'express'

import { env } from './config/env.js'
import { errorHandler } from './middlewares/error-handler.js'
import { notFound } from './middlewares/not-found.js'
import { routes } from './routes/index.js'

export const app = express()

app.use(cors({ origin: env.corsOrigin }))
app.use(express.json())

app.use(routes)

app.use(notFound)
app.use(errorHandler)

// O Vercel usa a exportação padrão deste arquivo como a função da API
export default app
