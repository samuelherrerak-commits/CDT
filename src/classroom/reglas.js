// Reglas puras de una actividad diaria (sin React ni red), para poder probarlas.

/** Valor inicial de un paso según su tipo. */
export function vacio(paso) {
  switch (paso.tipo) {
    case 'lista': case 'agradecer': return Array(paso.meta || 1).fill('')
    case 'lectura': case 'frase': case 'nocturna': case 'hacer': return false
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
    case 'lectura': case 'frase': case 'hacer': return valor === true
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

/** Racha de un reto a partir de sus entregas (con el día de cada actividad). `extra` suma un día recién completado. */
export function rachaDe(hoy, entregas, extra) {
  const dias = new Set(entregas.filter((e) => e.completada_en && e.actividad?.dia).map((e) => e.actividad.dia))
  if (extra) dias.add(extra)
  return racha(hoy, dias)
}

/** Mensaje corto según la racha. Sin culpa: si se rompió, se dice y se sigue. */
export function mensajeRacha(n) {
  if (n <= 0) return 'Hoy empiezas una nueva racha.'
  if (n === 1) return 'Primer día seguido. Así se empieza.'
  if (n < 7) return `${n} días seguidos. Sigue así.`
  if (n < 14) return `${n} días seguidos. Ya es un hábito en marcha.`
  if (n < 21) return `${n} días seguidos. Tu constancia se nota.`
  return `${n} días seguidos. Estás a un paso de terminar.`
}
