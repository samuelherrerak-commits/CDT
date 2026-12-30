// node --test src/gestion/ui.test.mjs  (solo la parte pura: no importa React)
import test from 'node:test'
import assert from 'node:assert/strict'
const FECHA = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' })
const src = (await import('node:fs')).readFileSync(new URL('./ui.jsx', import.meta.url), 'utf8')
const fn = new Function('FECHA', src.match(/export function fechaCorta[\s\S]*?\n}\n/)[0].replace('export function', 'return function') )(FECHA)
test('una fecha rota o ausente no lanza error', () => {
  assert.equal(fn(null), '—'); assert.equal(fn(undefined), '—'); assert.equal(fn('no es fecha'), '—'); assert.equal(fn('undefinedT12:00:00'), '—')
  assert.match(fn('2026-12-24T12:00:00'), /24/)
})
