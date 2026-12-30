// Reglas puras del constructor de retos (sin React ni red), para poder probarlas.
import { validarTema } from '../classroom/tema.js'

export const TIPOS_PASO = [
  ['hacer', 'Hacer algo (casilla “Ya lo hice”)'],
  ['lista', 'Lista numerada (ej. 10 bendiciones)'],
  ['agradecer', 'Agradecer por adelantado'],
  ['reflexion', 'Pregunta abierta'],
  ['encuesta', 'Encuesta de opciones'],
  ['lectura', 'Lectura (casilla “Ya lo leí”)'],
  ['frase', 'Frase para decir en voz alta'],
  ['nocturna', 'Para la noche (opcional)'],
  ['grupo', 'Compartir con el grupo (opcional)'],
]
export const TIPOS_MEDIO = [['imagen', 'Imagen'], ['audio', 'Audio'], ['video', 'Video'], ['pdf', 'PDF'], ['enlace', 'Enlace']]

/** Un paso nuevo con los campos que su tipo necesita. */
export function pasoNuevo(tipo) {
  const base = { tipo, titulo: '' }
  switch (tipo) {
    case 'lista': return { ...base, meta: 10 }
    case 'agradecer': return { ...base, meta: 3, ejemplos: [] }
    case 'encuesta': return { ...base, opciones: ['', ''] }
    case 'lectura': return { ...base, texto: '' }
    case 'frase': return { ...base, frase: '' }
    case 'grupo': return { tipo, titulo: base.titulo, pregunta: '' }
    default: return base
  }
}

/** La actividad con el contenido ya limpio: sin renglones vacíos y con cada campo de su tipo. Devuelve { error } si algo no sirve. */
export function limpiarActividad(a, duracion) {
  const dia = Number(a.dia)
  if (!Number.isInteger(dia) || dia < 1 || dia > duracion) return { error: `El día debe estar entre 1 y ${duracion}.` }
  const titulo = (a.titulo || '').trim()
  if (!titulo) return { error: 'Escribe el título del día.' }
  const medios = []
  for (const [i, m] of (a.medios || []).entries()) {
    const url = (m.url || '').trim()
    if (!url && !(m.titulo || '').trim()) continue
    if (!/^(\/(?!\/)|https:\/\/)/.test(url)) return { error: `El medio ${i + 1} necesita una dirección que empiece con https:// o con /.` }
    medios.push({ tipo: m.tipo, titulo: (m.titulo || '').trim(), url })
  }
  const pasos = []
  for (const [i, p] of (a.pasos || []).entries()) {
    const n = `El paso ${i + 1}`
    const t = (p.titulo || '').trim()
    if (p.tipo !== 'grupo' && p.tipo !== 'frase' && !t) return { error: `${n} necesita un título.` }
    const salida = { tipo: p.tipo, titulo: t }
    if (p.tipo === 'lista' || p.tipo === 'agradecer') {
      const meta = Number(p.meta)
      if (!Number.isInteger(meta) || meta < 1 || meta > 30) return { error: `${n}: la cantidad de renglones va de 1 a 30.` }
      salida.meta = meta
      if (p.tipo === 'agradecer') salida.ejemplos = (p.ejemplos || []).map((x) => x.trim()).filter(Boolean)
    }
    if (p.tipo === 'encuesta') {
      const op = (p.opciones || []).map((x) => x.trim()).filter(Boolean)
      if (op.length < 2) return { error: `${n}: la encuesta necesita al menos 2 opciones.` }
      if (new Set(op).size !== op.length) return { error: `${n}: hay opciones repetidas.` }
      salida.opciones = op
    }
    if (p.tipo === 'lectura') salida.texto = (p.texto || '').trim()
    if (p.tipo === 'frase') { const f = (p.frase || '').trim(); if (!f) return { error: `${n}: escribe la frase.` }; salida.frase = f }
    if (p.tipo === 'grupo') { const q = (p.pregunta || '').trim(); if (!q) return { error: `${n}: escribe la pregunta para el grupo.` }; salida.pregunta = q; salida.titulo = t || 'Compartir con el grupo' }
    pasos.push(salida)
  }
  if (a.estado === 'publicada' && pasos.length === 0) return { error: 'Para publicar el día agrega al menos un paso.' }
  const t = validarTema(a.tema)
  if (t.error) return { error: t.error }
  return { fila: { dia, titulo, consigna: (a.consigna || '').trim(), estado: a.estado === 'publicada' ? 'publicada' : 'borrador', medios, pasos, tema: t.tema } }
}

/** Etapa a la que pertenece un día según los rangos (o null). */
export const etapaDelDia = (etapas, dia) => etapas.find((e) => dia >= e.dia_desde && dia <= e.dia_hasta)?.id ?? null

/** Cambiar el orden o quitar pasos de un día que ya tiene entregas descoloca sus respuestas (se guardan por posición). */
export function cambiaEstructura(antes, despues) {
  if (antes.length !== despues.length) return true
  return antes.some((p, i) => p.tipo !== despues[i].tipo || (p.titulo || '') !== (despues[i].titulo || ''))
}

export function moverPaso(pasos, i, d) {
  const j = i + d
  if (j < 0 || j >= pasos.length) return pasos
  const n = [...pasos];[n[i], n[j]] = [n[j], n[i]]
  return n
}

/** Estado de avance de una persona en un reto: lo que ve el profesor en la tabla de participantes. */
export function avance({ dia, duracion, entregas }) {
  const hechas = entregas.filter((e) => e.completada_en).length
  const hoy = Math.min(Math.max(dia, 0), duracion)
  const alDia = hoy === 0 ? true : hechas >= Math.max(0, hoy - 1)
  return { hechas, hoy, pct: duracion ? Math.round((hechas / duracion) * 100) : 0, alDia }
}
