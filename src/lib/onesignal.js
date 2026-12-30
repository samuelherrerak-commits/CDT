/**
 * OneSignal Web Push (SDK v16). La persona se identifica con su correo (external_id) para que el servidor
 * pueda avisarle a ella en concreto. Sin VITE_ONESIGNAL_APP_ID todo esto queda apagado y la app sigue
 * funcionando con los avisos locales (solo con la app abierta).
 */
const APP_ID = import.meta.env.VITE_ONESIGNAL_APP_ID
export const pushConfigurado = !!APP_ID
let suscrito = false

const cola = (fn) => { window.OneSignalDeferred = window.OneSignalDeferred || []; window.OneSignalDeferred.push(fn) }

export function iniciarPush() {
  if (!APP_ID || document.getElementById('onesignal-sdk')) return
  const s = document.createElement('script')
  s.id = 'onesignal-sdk'
  s.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js'
  s.defer = true
  document.head.appendChild(s)
  cola(async (OS) => {
    // Un solo service worker (sw.js) que importa el de OneSignal: no pueden convivir dos en el mismo alcance.
    await OS.init({ appId: APP_ID, serviceWorkerPath: 'sw.js', serviceWorkerParam: { scope: '/' }, notifyButton: { enable: false }, allowLocalhostAsSecureOrigin: true })
    suscrito = !!OS.User.PushSubscription.optedIn
    // Si el navegador ya dio permiso (antes de conectar OneSignal, por ejemplo), el aviso de "Activar" no sale y nada
    // suscribiría el aparato: se suscribe aquí. Sin permiso previo no se hace nada (no se pide permiso por sorpresa).
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && !OS.User.PushSubscription.optedIn) {
      try { await OS.User.PushSubscription.optIn(); suscrito = !!OS.User.PushSubscription.optedIn } catch { /* se reintenta en la próxima carga */ }
    }
    OS.User.PushSubscription.addEventListener('change', (e) => { suscrito = !!e.current.optedIn })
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

/**
 * Pide el permiso de notificaciones. El permiso se pide DIRECTO con la API del navegador, dentro del toque de la persona:
 * en iPhone (app instalada) es la única forma fiable, y pasar por la cola del SDK podía dejar el botón sin respuesta.
 * Con permiso dado, la suscripción en OneSignal sigue en segundo plano.
 */
export async function pedirPermisoPush() {
  if (typeof Notification === 'undefined') return 'unsupported'
  const r = await new Promise((resolver) => {
    try { const p = Notification.requestPermission(resolver); if (p && typeof p.then === 'function') p.then(resolver, () => resolver(Notification.permission)) }
    catch { resolver(Notification.permission) }
  })
  if (r === 'granted' && APP_ID) pendiente = suscribirPush()
  return r
}
