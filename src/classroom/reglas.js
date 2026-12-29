// Reglas puras de una actividad diaria (sin React ni red), para poder probarlas.

/** Valor inicial de un paso según su tipo. */
export function vacio(paso) {
  switch (paso.tipo) {
    case 'lista': case 'agradecer': return Array(paso.meta || 1).fill('')
    case 'lectura': case 'frase': case 'nocturna': return false
    default: return '' // reflexion, encuesta, grupo
  }
}

/** Respuestas guardadas + lo que falte, con una entrada por paso (clave = posición del paso). */
export function respuestasIniciales(pasos, guardadas = {}) {
  const r = {}
  pasos.forEach((p, i) => {
    const g = guardadas[i], v = vacio(p)
    r[i] = Array.isArray(v) ? v.map((_, k) => (Array.isArray(g) && typeof g[k] === 'string' ? g[k] : '')) : (typeof g === typeof v ? g : v)
  })
  return r
}

const lleno = (s) => typeof s === 'string' && s.trim().length > 0

/** ¿Este paso ya cuenta como hecho? La piedra mágica (nocturna) y "compartir con el grupo" son opcionales. */
export function pasoHecho(paso, valor) {
  switch (paso.tipo) {
    case 'lista': case 'agradecer': return Array.isArray(valor) && valor.every(lleno)
    case 'reflexion': case 'encuesta': return lleno(valor)
    case 'lectura': case 'frase': return valor === true
    default: return true // nocturna, grupo
  }
}
export const esOpcional = (paso) => paso.tipo === 'nocturna' || paso.tipo === 'grupo'

export function faltantes(pasos, resp) {
  return pasos.flatMap((p, i) => (esOpcional(p) || pasoHecho(p, resp[i]) ? [] : [i]))
}
export const diaCompleto = (pasos, resp) => faltantes(pasos, resp).length === 0

/** Cantidad de cosas escritas, para el resumen del día. */
export function resumen(pasos, resp) {
  let escritas = 0, agradecidas = 0, noche = false
  pasos.forEach((p, i) => {
    const v = resp[i]
    if (p.tipo === 'lista') escritas += v.filter(lleno).length
    if (p.tipo === 'agradecer') agradecidas += v.filter(lleno).length
    if (p.tipo === 'nocturna') noche = v === true
  })
  return { escritas, agradecidas, noche }
}

/** Estado de un día en el mapa del reto. */
export function estadoDia({ dia, hoy, hayActividad, completada }) {
  if (dia > hoy) return 'futuro'
  if (completada) return 'hecho'
  if (!hayActividad) return 'vacio'
  return dia === hoy ? 'hoy' : 'pendiente'
}

/** Días completados seguidos hasta hoy (hoy cuenta solo si ya está hecho; no corta la racha si aún no lo haces). */
export function racha(hoy, completadas /* Set de días */) {
  let n = 0, d = completadas.has(hoy) ? hoy : hoy - 1
  while (d >= 1 && completadas.has(d)) { n++; d-- }
  return n
}
