// Función Edge `avisos-diarios`: la llama pg_cron dos veces al día y manda el aviso del reto por OneSignal.
// Secretos (los escribe una persona en el panel de Supabase, nunca en el repositorio ni en un chat):
//   ONESIGNAL_API_KEY  clave REST de OneSignal. Opcional si está en el vault de la base (secreto `onesignal_api_key`)
//   ONESIGNAL_APP_ID   opcional: ID público de la app de MTH (hay uno por defecto)
//   SITIO_URL          opcional, por defecto https://centro-mth.onrender.com
// SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY las inyecta Supabase. El secreto de la llamada (x-aviso-secret) está en el vault
// de la base y se comprueba con aviso_secreto_ok(), así no hay que guardarlo también como secreto de la función.
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { enviarAvisos, type Momento } from './enviar.ts'

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('no autorizado', { status: 401 })
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: permitido } = await sb.rpc('aviso_secreto_ok', { p: req.headers.get('x-aviso-secret') ?? '' })
  if (permitido !== true) return new Response('no autorizado', { status: 401 })

  const appId = Deno.env.get('ONESIGNAL_APP_ID') ?? '240d794e-bc3d-46c3-96c4-5b9180424f31'
  const apiKey = Deno.env.get('ONESIGNAL_API_KEY') || (await sb.rpc('onesignal_clave')).data
  if (!apiKey) return Response.json({ error: 'falta la clave de OneSignal (secreto ONESIGNAL_API_KEY o vault onesignal_api_key)' }, { status: 500 })

  const { momento } = await req.json().catch(() => ({ momento: 'manana' }))
  const m: Momento = momento === 'tarde' ? 'tarde' : 'manana'
  const { data, error } = await sb.rpc('usuarios_para_aviso')
  if (error) return Response.json({ error: error.message }, { status: 500 })

  const r = await enviarAvisos({ filas: data ?? [], momento: m, appId, apiKey, sitio: Deno.env.get('SITIO_URL') ?? 'https://centro-mth.onrender.com' })
  return Response.json({ momento: m, ...r })
})
