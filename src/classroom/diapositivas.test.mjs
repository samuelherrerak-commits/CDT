// node --test src/classroom/diapositivas.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { armarDiapositivas, pantallaInicial, puedeAvanzar, clasificarMedios, urlSegura } from './diapositivas.js'
import { respuestasIniciales } from './reglas.js'

const pasos = [{ tipo: 'lista', titulo: 'L', meta: 2 }, { tipo: 'reflexion', titulo: 'R' }, { tipo: 'nocturna', titulo: 'N' }, { tipo: 'hacer', titulo: 'H' }]
const act = (o = {}) => ({ consigna: 'Hola', medios: [{ tipo: 'imagen', titulo: 'a', url: '/x.webp' }], pasos, ...o })

test('el orden: portada, para empezar, material y un paso por pantalla', () => {
  assert.deepEqual(armarDiapositivas(act()).map((d) => d.k), ['portada', 'inicio', 'material', 'paso', 'paso', 'paso', 'paso'])
  assert.deepEqual(armarDiapositivas(act()).filter((d) => d.k === 'paso').map((d) => d.i), [0, 1, 2, 3])
})
test('sin mensaje o sin material no hay pantallas vacías', () => {
  assert.deepEqual(armarDiapositivas(act({ consigna: '  ' })).map((d) => d.k).slice(0, 3), ['portada', 'material', 'paso'])
  assert.deepEqual(armarDiapositivas(act({ medios: [] })).map((d) => d.k).slice(0, 3), ['portada', 'inicio', 'paso'])
  assert.deepEqual(armarDiapositivas(act({ pasos: [], medios: [], consigna: '' })), [{ k: 'portada' }])
})
test('un medio con dirección insegura no cuenta como material', () => {
  const m = [{ tipo: 'audio', url: 'javascript:alert(1)' }, { tipo: 'imagen', url: '//evil.test/x.png' }]
  const c = clasificarMedios(m)
  assert.equal(c.audios.length + c.imagenes.length, 0)
  assert.ok(urlSegura('/a.m4a') && urlSegura('https://x.test/a') && !urlSegura('http://x.test') && !urlSegura('//x') && !urlSegura(null))
})
test('se abre en la portada si no hay avance; en el primer paso pendiente si lo hay', () => {
  const d = armarDiapositivas(act()), p = pasos
  let r = respuestasIniciales(p, {})
  assert.equal(pantallaInicial(d, p, r, false), 0)
  r = respuestasIniciales(p, { 0: ['a', 'b'] })               // la lista está hecha, falta la reflexión
  assert.equal(d[pantallaInicial(d, p, r, false)].i, 1)
  r = respuestasIniciales(p, { 0: ['a', 'b'], 1: 'x' })       // la nocturna es opcional: sigue el "hacer"
  assert.equal(d[pantallaInicial(d, p, r, false)].i, 3)
  r = respuestasIniciales(p, { 0: ['a', 'b'], 1: 'x', 3: true })  // todo hecho: la última pantalla
  assert.equal(pantallaInicial(d, p, r, false), d.length - 1)
})
test('al revisar un día terminado se abre en el primer paso, no en la portada', () => {
  const d = armarDiapositivas(act()), r = respuestasIniciales(pasos, { 0: ['a', 'b'], 1: 'x', 3: true })
  assert.equal(d[pantallaInicial(d, pasos, r, true)].i, 0)
})
test('solo los pasos obligatorios sin hacer frenan el avance', () => {
  const r = respuestasIniciales(pasos, {})
  assert.equal(puedeAvanzar({ k: 'portada' }, pasos, r), true)
  assert.equal(puedeAvanzar({ k: 'paso', i: 0 }, pasos, r), false)   // lista vacía
  assert.equal(puedeAvanzar({ k: 'paso', i: 2 }, pasos, r), true)    // nocturna: opcional
  assert.equal(puedeAvanzar({ k: 'paso', i: 3 }, pasos, r), false)   // "hacer" sin marcar
  assert.equal(puedeAvanzar({ k: 'paso', i: 3 }, pasos, { ...r, 3: true }), true)
})
