/**
 * OneSignal Web Push (SDK v16). La persona se identifica con su correo (external_id) para que el servidor
 * pueda avisarle a ella en concreto. Sin VITE_ONESIGNAL_APP_ID todo esto queda apagado y la app sigue
 * funcionando con los avisos locales (solo con la app abierta).
 */
const APP_ID = import.meta.env.VITE_ONESIGNAL_APP_ID
export const pushConfigurado = !!APP_ID
let suscrito = false
let OSlisto = null // el SDK ya iniciado: con él se puede actuar DENTRO del toque de la persona (iPhone lo exige)
// Qué pasó al conectar OneSignal en este aparato (lo muestra la pantalla de diagnóstico /avisos).
const estado = { sdk: 'sin cargar', init: 'pendiente', error: '' }
const mensajeDe = (e) => String(e?.message || e || 'error desconocido').slice(0, 200)

const cola = (fn) => { window.OneSignalDeferred = window.OneSignalDeferred || []; window.OneSignalDeferred.push(fn) }

export function iniciarPush() {
  if (!APP_ID || document.getElementById('onesignal-sdk')) return
  const s = document.createElement('script')
  s.id = 'onesignal-sdk'
  s.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js'
  s.defer = true
  s.onload = () => { estado.sdk = 'cargó' }
  s.onerror = () => { estado.sdk = 'no cargó'; estado.error = 'No se pudo descargar el SDK de OneSignal (red o bloqueador).' }
  document.head.appendChild(s)
  cola(async (OS) => {
    try {
      // Un solo service worker (sw.js) que importa el de OneSignal: no pueden convivir dos en el mismo alcance.
      await OS.init({ appId: APP_ID, serviceWorkerPath: 'sw.js', serviceWorkerParam: { scope: '/' }, notifyButton: { enable: false }, allowLocalhostAsSecureOrigin: true })
      OSlisto = OS
      suscrito = !!OS.User.PushSubscription.optedIn
      // Si el navegador ya dio permiso (antes de conectar OneSignal, por ejemplo), el aviso de "Activar" no sale y nada
      // suscribiría el aparato: se suscribe aquí. Sin permiso previo no se hace nada (no se pide permiso por sorpresa).
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && !OS.User.PushSubscription.optedIn) {
        try { await OS.User.PushSubscription.optIn(); suscrito = !!OS.User.PushSubscription.optedIn } catch { /* se reintenta en la próxima carga */ }
      }
      OS.User.PushSubscription.addEventListener('change', (e) => { suscrito = !!e.current.optedIn })
      estado.init = 'ok'
    } catch (e) { estado.init = 'error'; estado.error = mensajeDe(e) }
  })
}

export const identificarPush = (email) => { if (APP_ID) cola((OS) => OS.login(email)) }
export const olvidarPush = () => { if (APP_ID) cola((OS) => OS.logout()) }

/** ¿Hay una suscripción push activa? Si sí, el servidor manda los avisos y la app no repite los locales. */
export const pushActivo = () => suscrito

/** Suscribe este aparato en OneSignal (el permiso del navegador ya debe estar dado). Nunca se queda colgada: a los 12 s responde false. */
export function suscribirPush() {
  if (!APP_ID) return Promise.resolve(false)
  return new Promise((resolver) => {
    const limite = setTimeout(() => resolver(false), 12000)
    cola(async (OS) => {
      try { await OS.User.PushSubscription.optIn(); suscrito = !!OS.User.PushSubscription.optedIn; resolver(suscrito) }
      catch { resolver(false) }
      finally { clearTimeout(limite) }
    })
  })
}

let pendiente = Promise.resolve(true)
/** Resultado de la última suscripción en curso (para avisar si falló sin haber bloqueado la pantalla). */
export const suscripcionPendiente = () => pendiente

/** Espera (hasta 6 s) a que la suscripción tenga su código de entrega: sin él, el aparato no recibe nada. */
async function esperarCodigo(OS) {
  for (let i = 0; i < 20; i++) {
    if (OS.User.PushSubscription.token) return true
    await new Promise((r) => setTimeout(r, 300))
  }
  return !!OS.User.PushSubscription.token
}

/**
 * Pide el permiso y registra el aparato. Se llama directamente desde el toque del botón.
 * iPhone solo deja crear la suscripción push dentro del mismo toque (no después de un "await" ni de otra tarea), así que
 * con el SDK ya listo se llama a optIn() de OneSignal de inmediato: él pide el permiso, registra el service worker y suscribe.
 * Si el SDK aún no está listo, se pide el permiso con la API del navegador y se suscribe después (puede fallar en iPhone).
 */
export function pedirPermisoPush() {
  if (typeof Notification === 'undefined') return Promise.resolve('unsupported')
  if (APP_ID && OSlisto) {
    const OS = OSlisto
    let intento
    try { intento = Promise.resolve(OS.User.PushSubscription.optIn()) } catch (e) { intento = Promise.reject(e) } // síncrono: dentro del toque
    pendiente = intento.then(async () => { suscrito = !!OS.User.PushSubscription.optedIn; return suscrito && (await esperarCodigo(OS)) }, () => false)
    return intento.then(() => Notification.permission, () => Notification.permission)
  }
  return new Promise((resolver) => {
    try { const p = Notification.requestPermission(resolver); if (p && typeof p.then === 'function') p.then(resolver, () => resolver(Notification.permission)) }
    catch { resolver(Notification.permission) }
  }).then((r) => { if (r === 'granted' && APP_ID) pendiente = suscribirPush(); return r })
}

/** Estado de los avisos en ESTE aparato, para la pantalla /avisos. Nunca se queda colgada (8 s) y no devuelve correos ni claves. */
export async function diagnosticoPush() {
  const reg = await navigator.serviceWorker?.getRegistration().catch(() => null)
  const base = {
    appId: APP_ID ? `${APP_ID.slice(0, 8)}…` : '',
    instalada: window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
    permiso: typeof Notification === 'undefined' ? 'no disponible' : Notification.permission,
    serviceWorker: reg ? (reg.active ? 'activo' : reg.installing || reg.waiting ? 'instalándose' : 'registrado') : 'sin registrar',
    sdk: estado.sdk, init: estado.init, error: estado.error,
    suscrito: false, idSuscripcion: '', conToken: false, identificado: false,
  }
  if (!APP_ID) return { ...base, error: 'Este sitio no trae el ID de OneSignal (VITE_ONESIGNAL_APP_ID).' }
  const leer = new Promise((resolver) => cola((OS) => {
    try {
      const p = OS.User.PushSubscription
      resolver({ suscrito: !!p.optedIn, idSuscripcion: p.id ? `${String(p.id).slice(0, 8)}…` : '', conToken: !!p.token, identificado: !!OS.User.externalId })
    } catch (e) { resolver({ error: mensajeDe(e) }) }
  }))
  const lectura = await Promise.race([leer, new Promise((r) => setTimeout(() => r({ error: base.error || 'OneSignal no respondió en 8 segundos.' }), 8000))])
  return { ...base, ...lectura, init: estado.init, error: lectura.error || estado.error }
}
