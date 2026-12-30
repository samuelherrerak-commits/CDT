// node --test src/gestion/reglas.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { limpiarActividad, pasoNuevo, moverPaso, etapaDelDia, cambiaEstructura, avance } from './reglas.js'

const base = (o = {}) => ({ dia: 3, titulo: ' Día 3 ', consigna: ' Hola ', estado: 'borrador', medios: [], pasos: [], ...o })

test('el día debe estar dentro de la duración y llevar título', () => {
  assert.match(limpiarActividad(base({ dia: 0 }), 28).error, /entre 1 y 28/)
  assert.match(limpiarActividad(base({ dia: 29 }), 28).error, /entre 1 y 28/)
  assert.match(limpiarActividad(base({ dia: 1.5 }), 28).error, /entre 1 y 28/)
  assert.match(limpiarActividad(base({ titulo: '  ' }), 28).error, /título/)
  const { fila } = limpiarActividad(base(), 28)
  assert.equal(fila.titulo, 'Día 3'); assert.equal(fila.consigna, 'Hola'); assert.equal(fila.dia, 3)
})
test('los medios exigen https o ruta propia; los renglones vacíos se descartan', () => {
  assert.match(limpiarActividad(base({ medios: [{ tipo: 'audio', titulo: 'a', url: 'http://x.test/a.m4a' }] }), 28).error, /https/)
  assert.match(limpiarActividad(base({ medios: [{ tipo: 'audio', titulo: 'a', url: 'javascript:alert(1)' }] }), 28).error, /https/)
  assert.match(limpiarActividad(base({ medios: [{ tipo: 'audio', titulo: 'a', url: '//evil.test/x' }] }), 28).error, /https/)
  const r = limpiarActividad(base({ medios: [{ tipo: 'audio', titulo: '', url: '' }, { tipo: 'imagen', titulo: ' Lámina ', url: '/retos/x.webp' }] }), 28)
  assert.deepEqual(r.fila.medios, [{ tipo: 'imagen', titulo: 'Lámina', url: '/retos/x.webp' }])
})
test('cada tipo de paso se valida con sus campos', () => {
  const p = (o) => limpiarActividad(base({ pasos: [o] }), 28)
  assert.match(p({ tipo: 'hacer', titulo: '' }).error, /título/)
  assert.match(p({ tipo: 'lista', titulo: 'x', meta: 0 }).error, /1 a 30/)
  assert.match(p({ tipo: 'lista', titulo: 'x', meta: 31 }).error, /1 a 30/)
  assert.match(p({ tipo: 'encuesta', titulo: 'x', opciones: ['Sí', ' '] }).error, /2 opciones/)
  assert.match(p({ tipo: 'encuesta', titulo: 'x', opciones: ['Sí', 'Sí'] }).error, /repetidas/)
  assert.match(p({ tipo: 'frase', titulo: '', frase: ' ' }).error, /frase/)
  assert.match(p({ tipo: 'grupo', titulo: '', pregunta: '' }).error, /pregunta/)
  assert.deepEqual(p({ tipo: 'encuesta', titulo: 'x', opciones: [' Sí ', 'No', ''] }).fila.pasos[0].opciones, ['Sí', 'No'])
  assert.deepEqual(p({ tipo: 'agradecer', titulo: 'x', meta: 3, ejemplos: [' a ', ''] }).fila.pasos[0], { tipo: 'agradecer', titulo: 'x', meta: 3, ejemplos: ['a'] })
  assert.equal(p({ tipo: 'frase', titulo: '', frase: 'Gracias' }).fila.pasos[0].frase, 'Gracias')
})
test('no se puede publicar un día sin pasos', () => {
  assert.match(limpiarActividad(base({ estado: 'publicada' }), 28).error, /al menos un paso/)
  assert.equal(limpiarActividad(base({ estado: 'publicada', pasos: [{ tipo: 'hacer', titulo: 'Respira' }] }), 28).fila.estado, 'publicada')
})
test('los pasos nuevos traen los campos de su tipo', () => {
  assert.deepEqual(pasoNuevo('lista'), { tipo: 'lista', titulo: '', meta: 10 })
  assert.deepEqual(pasoNuevo('encuesta').opciones, ['', ''])
  assert.ok('frase' in pasoNuevo('frase') && 'texto' in pasoNuevo('lectura') && 'pregunta' in pasoNuevo('grupo'))
})
test('mover pasos respeta los bordes', () => {
  const a = ['a', 'b', 'c']
  assert.deepEqual(moverPaso(a, 0, -1), a); assert.deepEqual(moverPaso(a, 2, 1), a)
  assert.deepEqual(moverPaso(a, 0, 1), ['b', 'a', 'c'])
})
test('la etapa se toma del rango de días', () => {
  const et = [{ id: 'e1', dia_desde: 1, dia_hasta: 7 }, { id: 'e2', dia_desde: 8, dia_hasta: 22 }]
  assert.equal(etapaDelDia(et, 7), 'e1'); assert.equal(etapaDelDia(et, 8), 'e2'); assert.equal(etapaDelDia(et, 23), null)
})
test('se avisa cuando cambia la estructura de pasos (las respuestas van por posición)', () => {
  const a = [{ tipo: 'hacer', titulo: 'A' }, { tipo: 'lista', titulo: 'B' }]
  assert.equal(cambiaEstructura(a, [...a]), false)
  assert.equal(cambiaEstructura(a, [a[1], a[0]]), true)
  assert.equal(cambiaEstructura(a, [a[0]]), true)
  assert.equal(cambiaEstructura(a, [a[0], { ...a[1], meta: 5 }]), false)
})
test('avance: al día si hizo todo hasta ayer', () => {
  assert.deepEqual(avance({ dia: 0, duracion: 28, entregas: [] }), { hechas: 0, hoy: 0, pct: 0, alDia: true })
  assert.equal(avance({ dia: 5, duracion: 28, entregas: [{ completada_en: 'x' }, { completada_en: 'x' }, { completada_en: 'x' }, { completada_en: 'x' }] }).alDia, true)
  assert.equal(avance({ dia: 5, duracion: 28, entregas: [{ completada_en: 'x' }] }).alDia, false)
  assert.equal(avance({ dia: 40, duracion: 28, entregas: [] }).hoy, 28)
  assert.equal(avance({ dia: 2, duracion: 28, entregas: [{ completada_en: null }] }).hechas, 0)
})

test('el aspecto del día (tema) se valida y viaja en la fila', () => {
  assert.deepEqual(limpiarActividad(base(), 28).fila.tema, {})
  assert.deepEqual(limpiarActividad(base({ tema: { color: 'indigo', dibujo: 'levitate', momento: ' Al despertar ' } }), 28).fila.tema, { color: 'indigo', dibujo: 'levitate', momento: 'Al despertar' })
  assert.match(limpiarActividad(base({ tema: { color: 'rosa' } }), 28).error, /color/)
  assert.match(limpiarActividad(base({ tema: { dibujo: 'constructor' } }), 28).error, /dibujo/)
  assert.match(limpiarActividad(base({ tema: { momento: 'x'.repeat(41) } }), 28).error, /40/)
  assert.deepEqual(limpiarActividad(base({ tema: { color: 'toString' } }), 28).error ? 'error' : 'ok', 'error')
})
