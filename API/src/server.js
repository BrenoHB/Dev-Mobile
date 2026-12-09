// Só para rodar no computador (npm run dev). No Vercel quem atende é o src/app.js.
import { app } from './app.js'
import { env } from './config/env.js'

app.listen(env.port, () => {
  console.log(`API rodando em http://localhost:${env.port}`)
})
