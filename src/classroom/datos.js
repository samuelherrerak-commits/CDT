import { supabase } from '../lib/supabase'
import { rachaDe } from './reglas'

const dato = ({ data, error }) => { if (error) throw new Error(error.message); return data }

/** Inicio: mis retos (con el día en que voy), el catálogo y los avisos. */
export async function cargarInicio(uid) {
  const [ins, productos, anuncios] = (await Promise.all([
    supabase.from('inscripciones').select('id, fecha_inicio, estado, reto:retos(id, slug, titulo, subtitulo, duracion_dias)').eq('alumno_id', uid).in('estado', ['activa', 'completada']).order('creada'),
    supabase.from('productos').select('id, slug, tipo, titulo, resumen, portada_url, color, precio_centavos, moneda, reto_id').eq('publicado', true).order('orden'),
    supabase.from('anuncios').select('id, titulo, mensaje, enlace, creado').order('creado', { ascending: false }).limit(6),
  ])).map(dato)

  const ids = ins.map((i) => i.id)
  const [dias, entregas] = await Promise.all([
    Promise.all(ins.map((i) => supabase.rpc('dia_actual', { p_inscripcion: i.id }).then(dato))),
    ids.length ? supabase.from('entregas').select('inscripcion_id, actividad_id, completada_en, actividad:actividades(dia)').in('inscripcion_id', ids).then(dato) : [],
  ])
  const misRetos = await Promise.all(ins.map(async (i, k) => {
    const dia = dias[k]
    const hoy = dia > 0 ? dato(await supabase.from('actividades').select('id, titulo').eq('reto_id', i.reto.id).eq('dia', dia).maybeSingle()) : null
    const mias = entregas.filter((e) => e.inscripcion_id === i.id)
    return { ...i, dia, hoy, racha: rachaDe(dia, mias), hechas: mias.filter((e) => e.completada_en).length, hoyHecha: !!(hoy && mias.some((e) => e.actividad_id === hoy.id && e.completada_en)) }
  }))
  const inscritos = new Set(ins.map((i) => i.reto.id))
  return { misRetos, tienda: productos.filter((p) => !p.reto_id || !inscritos.has(p.reto_id)), anuncios }
}

/** Un reto con mi inscripción, el día en que voy y lo que ya entregué. */
export async function cargarReto(slug, uid) {
  const reto = dato(await supabase.from('retos').select('id, slug, titulo, subtitulo, descripcion, duracion_dias, abierto').eq('slug', slug).maybeSingle())
  if (!reto) return null
  const ins = dato(await supabase.from('inscripciones').select('id, fecha_inicio, estado').eq('reto_id', reto.id).eq('alumno_id', uid).maybeSingle())
  const [etapas, actividades] = (await Promise.all([
    supabase.from('etapas').select('id, orden, titulo, objetivo, dia_desde, dia_hasta').eq('reto_id', reto.id).order('orden'),
    supabase.from('actividades').select('id, dia, titulo, etapa_id').eq('reto_id', reto.id).order('dia'),
  ])).map(dato)
  let dia = 0, entregas = [], producto = null
  if (!ins) producto = dato(await supabase.from('productos').select('slug').eq('reto_id', reto.id).eq('publicado', true).limit(1).maybeSingle())
  if (ins) {
    dia = dato(await supabase.rpc('dia_actual', { p_inscripcion: ins.id }))
    entregas = dato(await supabase.from('entregas').select('actividad_id, completada_en').eq('inscripcion_id', ins.id))
  }
  return { reto, ins, etapas, actividades, dia, entregas, producto }
}

/** La actividad completa de un día (la base de datos solo la entrega si ya te toca) y mi entrega, si existe. */
export async function cargarActividad(slug, n, uid) {
  const base = await cargarReto(slug, uid)
  if (!base) return null
  const dia = n === 'hoy' ? base.dia : n
  if (!base.ins || dia < 1 || dia > base.dia) return { ...base, diaPedido: dia, actividad: null, entrega: null }
  const actividad = dato(await supabase.from('actividades').select('id, dia, titulo, consigna, medios, pasos, tema').eq('reto_id', base.reto.id).eq('dia', dia).maybeSingle())
  const entrega = actividad ? dato(await supabase.from('entregas').select('id, respuestas, completada_en').eq('inscripcion_id', base.ins.id).eq('actividad_id', actividad.id).maybeSingle()) : null
  return { ...base, diaPedido: dia, actividad, entrega }
}

/** Guarda la entrega: la crea la primera vez y después solo actualiza (el alumno puede editar respuestas y completada_en, nada más). */
export async function guardarEntrega({ entregaId, inscripcionId, actividadId, respuestas, completar }) {
  if (!entregaId) {
    const fila = { inscripcion_id: inscripcionId, actividad_id: actividadId, respuestas }
    if (completar) fila.completada_en = new Date().toISOString()
    return dato(await supabase.from('entregas').insert(fila).select('id').single()).id
  }
  const cambios = { respuestas }
  if (completar) cambios.completada_en = new Date().toISOString()
  dato(await supabase.from('entregas').update(cambios).eq('id', entregaId))
  return entregaId
}

