import { createClient } from '@supabase/supabase-js'

// La URL y la clave "publishable" son públicas por diseño (van dentro del sitio). La seguridad la dan las reglas
// de la base de datos (RLS), no el secreto de esta clave. Nunca pongas aquí la clave secret ni la service_role.
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_KEY

export const configurado = !!(url && key)
export const supabase = configurado
  ? createClient(url, key, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null
