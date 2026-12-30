// node --test supabase/functions/avisos-diarios/enviar.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { armarAviso, enviarAvisos } from './enviar.ts'

const fila = (o = {}) => ({ email: 'Ana@Mail.com', nombre: 'Ana Pérez', reto_slug: 'gratitud-2026', reto_titulo: 'Reto', dia: 6, actividad_titulo: 'Funciona como Magia', racha: 3, ...o })

test('mañana: título con el día, nombre y racha; enlace directo a "hoy"', () => {
  const a = armarAviso(fila(), 'manana', 'https://sitio.test/')
  assert.equal(a.headings.es, 'Día 6: Funciona como Magia')
  assert.match(a.contents.es, /^Ana, ya está lista tu actividad de hoy\. Llevas 3 días seguidos\.$/)
  assert.equal(a.url, 'https://sitio.test/retos/gratitud-2026/hoy')
})
test('sin racha no se menciona; racha de 1 va en singular', () => {
  assert.doesNotMatch(armarAviso(fila({ racha: 0 }), 'manana', 'https://s.test').contents.es, /seguidos/)
  assert.match(armarAviso(fila({ racha: 1 }), 'manana', 'https://s.test').contents.es, /Llevas 1 día seguido\./)
})
test('tarde: invita sin culpa, con y sin racha', () => {
  assert.match(armarAviso(fila(), 'tarde', 'https://s.test').contents.es, /No pierdas tu racha de 3 días/)
  assert.equal(armarAviso(fila({ racha: 0 }), 'tarde', 'https://s.test').contents.es, 'Te toma unos minutos y hoy cuenta.')
})
test('sin nombre no queda una coma suelta', () => assert.match(armarAviso(fila({ nombre: '' }), 'manana', 'https://s.test').contents.es, /^Ya está lista/))
test('el slug va codificado en la URL', () => assert.equal(armarAviso(fila({ reto_slug: 'a b/c' }), 'manana', 'https://s.test').url, 'https://s.test/retos/a%20b%2Fc/hoy'))

test('enviarAvisos: un POST por persona, con la clave en la cabecera y el correo en minúsculas como external_id', async () => {
  const llamadas = []
  const fetchFn = async (url, init) => { llamadas.push({ url, init }); return { ok: true, json: async () => ({ id: 'abc' }) } }
  const r = await enviarAvisos({ filas: [fila(), fila({ email: 'luis@mail.com', nombre: 'Luis' })], momento: 'manana', appId: 'APP', apiKey: 'CLAVE', sitio: 'https://s.test', fetchFn })
  assert.deepEqual(r, { total: 2, enviados: 2, sin_dispositivo: 0, fallidos: 0 })
  assert.equal(llamadas.length, 2)
  assert.equal(llamadas[0].url, 'https://api.onesignal.com/notifications?c=push')
  assert.equal(llamadas[0].init.headers.Authorization, 'Key CLAVE')
  const cuerpo = JSON.parse(llamadas[0].init.body)
  assert.deepEqual(cuerpo.include_aliases, { external_id: ['ana@mail.com'] })
  assert.equal(cuerpo.app_id, 'APP'); assert.equal(cuerpo.target_channel, 'push')
})
test('enviarAvisos: cuenta los fallos (HTTP o red) y el resultado no contiene correos', async () => {
  let n = 0
  const fetchFn = async () => { n++; if (n === 1) return { ok: false }; if (n === 2) throw new Error('red'); return { ok: true, json: async () => ({ id: 'x' }) } }
  const r = await enviarAvisos({ filas: [fila(), fila(), fila()], momento: 'tarde', appId: 'A', apiKey: 'K', sitio: 'https://s.test', fetchFn, paralelo: 1 })
  assert.deepEqual(r, { total: 3, enviados: 1, sin_dispositivo: 0, fallidos: 2 })
  assert.doesNotMatch(JSON.stringify(r), /@/)
})
test('enviarAvisos: sin filas no llama a nadie', async () => {
  let n = 0
  const r = await enviarAvisos({ filas: [], momento: 'manana', appId: 'A', apiKey: 'K', sitio: 'https://s.test', fetchFn: async () => { n++; return { ok: true } } })
  assert.deepEqual(r, { total: 0, enviados: 0, sin_dispositivo: 0, fallidos: 0 }); assert.equal(n, 0)
})

test('enviarAvisos: si OneSignal acepta (200) pero no entrega (sin id), cuenta "sin dispositivo", no "enviado"', async () => {
  const fetchFn = async () => ({ ok: true, json: async () => ({ id: '', errors: ['All included players are not subscribed'] }) })
  const r = await enviarAvisos({ filas: [fila(), fila()], momento: 'manana', appId: 'A', apiKey: 'K', sitio: 'https://s.test', fetchFn })
  assert.deepEqual(r, { total: 2, enviados: 0, sin_dispositivo: 2, fallidos: 0 })
})
