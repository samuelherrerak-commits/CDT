// Lógica pura de los avisos diarios (sin APIs de Deno) para poder probarla con Node.
export type Fila = { email: string; nombre: string; reto_slug: string; reto_titulo: string; dia: number; actividad_titulo: string; racha: number }
export type Momento = 'manana' | 'tarde'

const dias = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`
const seguidos = (n: number) => `${dias(n)} ${n === 1 ? 'seguido' : 'seguidos'}`

/** El texto del aviso. Sin culpa: si no hay racha, no se menciona. */
export function armarAviso(f: Fila, momento: Momento, sitio: string) {
  const nombre = (f.nombre || '').split(' ')[0]
  const manana = momento === 'manana'
  return {
    headings: { es: manana ? `Día ${f.dia}: ${f.actividad_titulo}` : `Aún puedes hacer tu día ${f.dia}`, en: manana ? `Day ${f.dia}: ${f.actividad_titulo}` : `You can still do day ${f.dia}` },
    contents: {
      es: manana
        ? `${nombre ? nombre + ', ya' : 'Ya'} está lista tu actividad de hoy.${f.racha > 0 ? ` Llevas ${seguidos(f.racha)}.` : ''}`
        : f.racha > 0 ? `No pierdas tu racha de ${dias(f.racha)}. Te toma unos minutos.` : 'Te toma unos minutos y hoy cuenta.',
      en: manana ? 'Your activity for today is ready.' : 'It only takes a few minutes.',
    },
    url: `${sitio.replace(/\/$/, '')}/retos/${encodeURIComponent(f.reto_slug)}/hoy`,
  }
}

type Opciones = { filas: Fila[]; momento: Momento; appId: string; apiKey: string; sitio: string; fetchFn?: typeof fetch; paralelo?: number }

/** Manda un aviso por persona (cada uno lleva su día y su racha) en tandas pequeñas. Devuelve solo conteos: nunca correos.
 *  `sin_dispositivo`: la persona no tiene las notificaciones activadas (OneSignal acepta la petición pero no entrega nada). */
export async function enviarAvisos({ filas, momento, appId, apiKey, sitio, fetchFn = fetch, paralelo = 8 }: Opciones) {
  let enviados = 0, fallidos = 0, sinDispositivo = 0
  for (let i = 0; i < filas.length; i += paralelo) {
    await Promise.all(filas.slice(i, i + paralelo).map(async (f) => {
      const a = armarAviso(f, momento, sitio)
      try {
        const r = await fetchFn('https://api.onesignal.com/notifications?c=push', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Key ${apiKey}` },
          body: JSON.stringify({ app_id: appId, target_channel: 'push', include_aliases: { external_id: [f.email.toLowerCase()] }, headings: a.headings, contents: a.contents, url: a.url, ttl: 43200 }),
        })
        if (!r.ok) { fallidos++; return }
        // OneSignal responde 200 aun cuando no hay a quién entregar (sin dispositivo suscrito): entonces no trae `id`.
        const cuerpo = await r.json?.().catch(() => null)
        if (cuerpo && typeof cuerpo.id === 'string' && cuerpo.id !== '') enviados++; else if (cuerpo) sinDispositivo++; else enviados++
      } catch { fallidos++ }
    }))
  }
  return { total: filas.length, enviados, sin_dispositivo: sinDispositivo, fallidos }
}
