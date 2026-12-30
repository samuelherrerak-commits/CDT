// Lógica pura del envío de un anuncio (sin APIs de Deno) para probarla con Node.
export type Anuncio = { id: string; titulo: string; mensaje: string; enlace: string | null }

const recortar = (t: string, n: number) => (t.length <= n ? t : t.slice(0, n - 1).trimEnd() + '…')
const https = (u: string | null) => (u && /^https:\/\//.test(u) ? u : null)

/** Título y texto de la notificación. El enlace solo se usa si es https; si no, abre el sitio. */
export function armarNotificacion(a: Anuncio, sitio: string) {
  return { headings: { es: recortar(a.titulo, 60), en: recortar(a.titulo, 60) }, contents: { es: recortar(a.mensaje.replace(/\s+/g, ' '), 180), en: recortar(a.mensaje.replace(/\s+/g, ' '), 180) }, url: https(a.enlace) ?? sitio }
}

type Opciones = { anuncio: Anuncio; correos: string[]; appId: string; apiKey: string; sitio: string; fetchFn?: typeof fetch; lote?: number }

/** Manda la notificación en lotes (OneSignal admite hasta 2000 destinatarios por llamada). Devuelve solo conteos. */
export async function enviarAnuncio({ anuncio, correos, appId, apiKey, sitio, fetchFn = fetch, lote = 1000 }: Opciones) {
  const n = armarNotificacion(anuncio, sitio)
  let enviados = 0, sinDispositivo = 0, fallidos = 0
  for (let i = 0; i < correos.length; i += lote) {
    const parte = correos.slice(i, i + lote)
    try {
      const r = await fetchFn('https://api.onesignal.com/notifications?c=push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Key ${apiKey}` },
        body: JSON.stringify({ app_id: appId, target_channel: 'push', include_aliases: { external_id: parte }, headings: n.headings, contents: n.contents, url: n.url, ttl: 86400 }),
      })
      if (!r.ok) { fallidos += parte.length; continue }
      const cuerpo = await r.json?.().catch(() => null)
      if (cuerpo && typeof cuerpo.id === 'string' && cuerpo.id !== '') enviados += parte.length
      else sinDispositivo += parte.length
    } catch { fallidos += parte.length }
  }
  return { destinatarios: correos.length, enviados, sin_dispositivo: sinDispositivo, fallidos }
}
