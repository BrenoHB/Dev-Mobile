import { createClient } from '@supabase/supabase-js'

import { env } from '../config/env.js'

if (!env.supabaseUrl || !env.supabaseSecretKey) {
  throw new Error('Defina SUPABASE_URL e SUPABASE_SECRET_KEY no arquivo .env (ou nas variáveis do Vercel)')
}

export const supabase = createClient(env.supabaseUrl, env.supabaseSecretKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
})
