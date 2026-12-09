import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Valores falsos: os testes nunca falam com o Supabase de verdade
    env: {
      JWT_SECRET: 'segredo-de-teste',
      JWT_EXPIRES_IN: '7d',
      SUPABASE_URL: 'http://supabase.test',
      SUPABASE_SECRET_KEY: 'chave-de-teste',
    },
  },
})
