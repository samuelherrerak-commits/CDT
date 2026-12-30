// node --test src/classroom/tema.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { temaDe, validarTema, partirTitulo, PALETA, DIBUJOS, COLORES } from './tema.js'
import { readdirSync, readFileSync } from 'node:fs'

test('un día sin tema recibe uno por su número, siempre válido', () => {
  for (const dia of [1, 2, 5, 6, 28, 400]) {
    const t = temaDe({ dia, tema: {} })
    assert.ok(Object.hasOwn(PALETA, t.color) && Object.hasOwn(DIBUJOS, t.dibujo), `día ${dia}`)
  }
  assert.notEqual(temaDe({ dia: 1 }).color, temaDe({ dia: 2 }).color)
})
test('valores desconocidos o raros no rompen nada (se usa el del día)', () => {
  for (const tema of [{ color: 'rojo', dibujo: '../x' }, null, [], 'x', { color: '__proto__', dibujo: 'constructor' }]) {
    const t = temaDe({ dia: 3, tema })
    assert.ok(Object.hasOwn(PALETA, t.color) && Object.hasOwn(DIBUJOS, t.dibujo))
  }
})
test('respeta el tema guardado y recorta la etiqueta', () => {
  const t = temaDe({ dia: 9, tema: { color: 'indigo', dibujo: 'levitate', momento: '  Antes de dormir ' } })
  assert.deepEqual([t.color, t.dibujo, t.momento, t.bg], ['indigo', 'levitate', 'Antes de dormir', '#2F3A8F'])
})
test('validarTema: acepta vacío y rechaza lo desconocido', () => {
  assert.deepEqual(validarTema({}).tema, {})
  assert.deepEqual(validarTema({ color: 'verde', dibujo: 'coffee', momento: ' Hoy ' }).tema, { color: 'verde', dibujo: 'coffee', momento: 'Hoy' })
  assert.match(validarTema({ color: 'rojo' }).error, /color/)
  assert.match(validarTema({ dibujo: 'perro' }).error, /dibujo/)
  assert.match(validarTema({ momento: 'x'.repeat(41) }).error, /40/)
})
test('cada dibujo declarado existe como archivo y trae el color base que se recolorea', () => {
  const archivos = readdirSync(new URL('./doodles', import.meta.url)).map((f) => f.replace('.svg', '')).sort()
  assert.deepEqual(Object.keys(DIBUJOS).sort(), archivos)
  for (const a of archivos) assert.ok(readFileSync(new URL(`./doodles/${a}.svg`, import.meta.url), 'utf8').includes('#FF5678'), a)
})
test('los 5 colores tienen texto legible sobre el fondo del día (contraste ≥ 3 para texto grande)', () => {
  const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }
  const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
  for (const c of COLORES) assert.ok(cr(PALETA[c].fg, PALETA[c].bg) >= 3, `${c}: ${cr(PALETA[c].fg, PALETA[c].bg).toFixed(2)}`)
})
test('partirTitulo deja la última palabra para marcarla', () => {
  assert.deepEqual(partirTitulo('Contar las bendiciones'), { resto: 'Contar las', ultima: 'bendiciones' })
  assert.deepEqual(partirTitulo('Gracias'), { resto: '', ultima: 'Gracias' })
  assert.deepEqual(partirTitulo(' '), { resto: '', ultima: '' })
})
