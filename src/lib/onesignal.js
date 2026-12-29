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

export function pedirPermisoPush() {
  if (!APP_ID) return Notification.requestPermission()
  return new Promise((resolver) => {
    const limite = setTimeout(() => Notification.requestPermission().then(resolver), 4000) // SDK bloqueado: permiso del navegador
    cola(async (OS) => { clearTimeout(limite); await OS.Notifications.requestPermission(); resolver(Notification.permission) })
  })
}
