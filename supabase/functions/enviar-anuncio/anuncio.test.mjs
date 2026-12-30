// node --test supabase/functions/enviar-anuncio/anuncio.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { armarNotificacion, enviarAnuncio } from './anuncio.ts'

const a = (o = {}) => ({ id: 'x', titulo: 'Hoy hay clase en vivo', mensaje: 'Nos vemos a las 7 p.m.\nTraigan su lista.', enlace: null, ...o })

test('el texto se aplana y se recorta; sin enlace abre el sitio', () => {
  const n = armarNotificacion(a({ mensaje: 'x'.repeat(400) }), 'https://s.test')
  assert.ok(n.contents.es.length <= 180 && n.contents.es.endsWith('…'))
  assert.equal(armarNotificacion(a(), 'https://s.test').contents.es, 'Nos vemos a las 7 p.m. Traigan su lista.')
  assert.equal(n.url, 'https://s.test')
})
test('solo se usa el enlace si es https (nada de javascript: ni http:)', () => {
  assert.equal(armarNotificacion(a({ enlace: 'https://zoom.us/j/1' }), 'https://s.test').url, 'https://zoom.us/j/1')
  assert.equal(armarNotificacion(a({ enlace: 'javascript:alert(1)' }), 'https://s.test').url, 'https://s.test')
  assert.equal(armarNotificacion(a({ enlace: 'http://x.test' }), 'https://s.test').url, 'https://s.test')
})
test('manda por lotes con la clave en la cabecera y devuelve solo conteos', async () => {
  const llamadas = []
  const fetchFn = async (u, init) => { llamadas.push(JSON.parse(init.body)); return { ok: true, json: async () => ({ id: 'n1' }) } }
  const correos = Array.from({ length: 2500 }, (_, i) => `p${i}@m.com`)
  const r = await enviarAnuncio({ anuncio: a(), correos, appId: 'APP', apiKey: 'K', sitio: 'https://s.test', fetchFn })
  assert.deepEqual(r, { destinatarios: 2500, enviados: 2500, sin_dispositivo: 0, fallidos: 0 })
  assert.deepEqual(llamadas.map((l) => l.include_aliases.external_id.length), [1000, 1000, 500])
  assert.doesNotMatch(JSON.stringify(r), /@/)
})
test('distingue sin dispositivo (200 sin id) de fallo (HTTP o red)', async () => {
  const respuestas = [{ ok: true, json: async () => ({ id: '', errors: ['no subscribed'] }) }, { ok: false }, 'red']
  let n = 0
  const fetchFn = async () => { const r = respuestas[n++]; if (r === 'red') throw new Error('x'); return r }
  const r = await enviarAnuncio({ anuncio: a(), correos: ['a@m.com', 'b@m.com', 'c@m.com'], appId: 'A', apiKey: 'K', sitio: 'https://s.test', fetchFn, lote: 1 })
  assert.deepEqual(r, { destinatarios: 3, enviados: 0, sin_dispositivo: 1, fallidos: 2 })
})
test('sin destinatarios no llama a nadie', async () => {
  let n = 0
  const r = await enviarAnuncio({ anuncio: a(), correos: [], appId: 'A', apiKey: 'K', sitio: 'https://s.test', fetchFn: async () => { n++; return { ok: true } } })
  assert.equal(n, 0); assert.equal(r.destinatarios, 0)
})
