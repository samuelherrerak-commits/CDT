// Función Edge `enviar-anuncio`: el panel de gestión la llama (con la sesión de la persona) para notificar un anuncio por OneSignal.
// Quién puede: lo decide la base con puede_anunciar() usando la sesión de quien llama. A quién le llega: destinatarios_anuncio() (solo servidor).
// La clave de OneSignal se lee del vault (onesignal_clave()) o del secreto ONESIGNAL_API_KEY.
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { enviarAnuncio } from './anuncio.ts'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const responder = (cuerpo: unknown, status = 200) => Response.json(cuerpo, { status, headers: cors })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (req.method !== 'POST') return responder({ error: 'método no permitido' }, 405)
  const auth = req.headers.get('Authorization') ?? ''
  if (!auth.startsWith('Bearer ')) return responder({ error: 'sin sesión' }, 401)

  const { anuncio_id, reenviar } = await req.json().catch(() => ({}))
  if (typeof anuncio_id !== 'string' || !/^[0-9a-f-]{36}$/i.test(anuncio_id)) return responder({ error: 'anuncio inválido' }, 400)

  // 1) ¿Quien llama puede notificar este anuncio? (con SU sesión, no con la del servidor)
  const persona = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } })
  const { data: puede } = await persona.rpc('puede_anunciar', { p_anuncio: anuncio_id })
  if (puede !== true) return responder({ error: 'no tienes permiso para notificar este anuncio' }, 403)

  // 2) Con el servidor: datos del anuncio, destinatarios y clave.
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: a } = await sb.from('anuncios').select('id, titulo, mensaje, enlace, push_enviado').eq('id', anuncio_id).maybeSingle()
  if (!a) return responder({ error: 'el anuncio no existe' }, 404)
  if (a.push_enviado && !reenviar) return responder({ error: 'ya_enviado', enviado_en: a.push_enviado }, 409)
  const apiKey = Deno.env.get('ONESIGNAL_API_KEY') || (await sb.rpc('onesignal_clave')).data
  if (!apiKey) return responder({ error: 'falta la clave de OneSignal' }, 500)
  const { data: filas, error } = await sb.rpc('destinatarios_anuncio', { p_anuncio: anuncio_id })
  if (error) return responder({ error: error.message }, 500)

  const r = await enviarAnuncio({
    anuncio: a, correos: (filas ?? []).map((f: { email: string }) => f.email), apiKey,
    appId: Deno.env.get('ONESIGNAL_APP_ID') ?? '240d794e-bc3d-46c3-96c4-5b9180424f31',
    sitio: Deno.env.get('SITIO_URL') ?? 'https://centro-mth.onrender.com',
  })
  if (r.enviados > 0 || r.sin_dispositivo > 0) await sb.rpc('marcar_anuncio_notificado', { p_anuncio: anuncio_id })
  return responder(r)
})
