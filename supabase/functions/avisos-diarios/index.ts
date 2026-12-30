// Función Edge `avisos-diarios`: la llama pg_cron dos veces al día y manda el aviso del reto por OneSignal.
// Secretos (se guardan con `supabase secrets set`, nunca en el repositorio):
//   ONESIGNAL_API_KEY  clave REST de OneSignal (la nueva, no la que se pegó en el chat)
//   ONESIGNAL_APP_ID   ID público de la app de MTH
//   AVISO_SECRET       secreto compartido con pg_cron (cabecera x-aviso-secret)
//   SITIO_URL          opcional, por defecto https://centro-mth.onrender.com
// SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY las inyecta Supabase.
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { enviarAvisos, type Momento } from './enviar.ts'

const igual = (a: string, b: string) => { // comparación de tiempo constante
  if (a.length !== b.length) return false
  let r = 0
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}

Deno.serve(async (req) => {
  const secreto = Deno.env.get('AVISO_SECRET') ?? ''
  if (req.method !== 'POST' || !secreto || !igual(req.headers.get('x-aviso-secret') ?? '', secreto)) return new Response('no autorizado', { status: 401 })
  const appId = Deno.env.get('ONESIGNAL_APP_ID'), apiKey = Deno.env.get('ONESIGNAL_API_KEY')
  if (!appId || !apiKey) return Response.json({ error: 'falta ONESIGNAL_APP_ID u ONESIGNAL_API_KEY' }, { status: 500 })

  const { momento } = await req.json().catch(() => ({ momento: 'manana' }))
  const m: Momento = momento === 'tarde' ? 'tarde' : 'manana'
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data, error } = await sb.rpc('usuarios_para_aviso')
  if (error) return Response.json({ error: error.message }, { status: 500 })

  const r = await enviarAvisos({ filas: data ?? [], momento: m, appId, apiKey, sitio: Deno.env.get('SITIO_URL') ?? 'https://centro-mth.onrender.com' })
  return Response.json({ momento: m, ...r })
})
