// Un solo service worker para todo el sitio. OneSignal lo necesita para recibir avisos con la app cerrada,
// y no puede haber dos en el mismo alcance, así que importamos el suyo aquí.
try { importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js') } catch (e) { /* sin red: seguimos sin push */ }

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

// Avisos locales de la app (los de OneSignal los gestiona su propio código): llevan a la contabilidad del tiempo.
self.addEventListener('notificationclick', (event) => {
  const kind = event.notification.data?.kind
  if (!kind) return
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) { c.postMessage({ type: 'registrar', kind }); return c.focus() }
      }
      return self.clients.openWindow(kind === 'despertar' ? '/e/contabilidad?sueno=1' : '/e/contabilidad?registrar=1')
    }),
  )
})
