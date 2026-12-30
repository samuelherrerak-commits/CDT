import { supabase } from '../lib/supabase'
import { etapaDelDia } from './reglas'

const dato = ({ data, error }) => { if (error) throw new Error(error.message); return data }
const msg = (e) => (/row-level security|permission denied/i.test(e.message) ? 'No tienes permiso para hacer esto.' : e.message)
const lanzar = (fn) => async (...a) => { try { return await fn(...a) } catch (e) { throw new Error(msg(e)) } }

/** Retos que la persona puede gestionar (el administrador ve todos; el profesor, los suyos), con sus conteos. */
export const listarRetosGestion = lanzar(async () => {
  const [retos, ins, acts] = await Promise.all([
    supabase.from('retos').select('id, slug, titulo, duracion_dias, estado, coach_id').order('creado').then(dato),
    supabase.from('inscripciones').select('reto_id, estado').then(dato),
    supabase.from('actividades').select('reto_id, estado').then(dato),
  ])
  return retos.map((r) => ({
    ...r,
    inscritos: ins.filter((i) => i.reto_id === r.id && i.estado === 'activa').length,
    publicadas: acts.filter((a) => a.reto_id === r.id && a.estado === 'publicada').length,
    borradores: acts.filter((a) => a.reto_id === r.id && a.estado === 'borrador').length,
  }))
})

export const pagosPendientes = lanzar(async () => (await supabase.from('pedidos').select('id', { count: 'exact', head: true }).eq('estado', 'pendiente')).count ?? 0)

/** Un reto con sus etapas y todas sus actividades (borradores incluidos). */
export const cargarConstructor = lanzar(async (slug) => {
  const reto = dato(await supabase.from('retos').select('id, slug, titulo, subtitulo, descripcion, duracion_dias, estado').eq('slug', slug).maybeSingle())
  if (!reto) return null
  const [etapas, actividades, entregas] = await Promise.all([
    supabase.from('etapas').select('id, orden, titulo, objetivo, dia_desde, dia_hasta').eq('reto_id', reto.id).order('orden').then(dato),
    supabase.from('actividades').select('id, dia, titulo, consigna, estado, medios, pasos, etapa_id, tema').eq('reto_id', reto.id).order('dia').then(dato),
    supabase.from('entregas').select('actividad_id').not('completada_en', 'is', null).then(dato),
  ])
  const conEntregas = new Set(entregas.map((e) => e.actividad_id))
  return { reto, etapas, actividades: actividades.map((a) => ({ ...a, tieneEntregas: conEntregas.has(a.id) })) }
})

/** Crea o actualiza el día (la pareja reto + día es única). */
export const guardarActividad = lanzar(async (reto, etapas, fila) => {
  const e = etapaDelDia(etapas, fila.dia)
  return dato(await supabase.from('actividades').upsert({ reto_id: reto.id, etapa_id: e, ...fila }, { onConflict: 'reto_id,dia' }).select('id').single())
})
export const cambiarEstadoDia = lanzar(async (id, estado) => dato(await supabase.from('actividades').update({ estado }).eq('id', id).select('id')))
export const publicarTodos = lanzar(async (retoId) => dato(await supabase.from('actividades').update({ estado: 'publicada' }).eq('reto_id', retoId).eq('estado', 'borrador').select('id')))
export const borrarActividad = lanzar(async (id) => dato(await supabase.from('actividades').delete().eq('id', id).select('id')))
export const guardarReto = lanzar(async (id, fila) => dato(await supabase.from('retos').update(fila).eq('id', id).select('id')))

/** Participantes de un reto con su día actual y lo que han entregado. */
export const listarParticipantes = lanzar(async (retoId) => {
  const ins = dato(await supabase.from('inscripciones').select('id, estado, fecha_inicio, origen, alumno:perfiles(id, nombre, email, rol)').eq('reto_id', retoId).order('creada'))
  if (!ins.length) return []
  const [dias, entregas] = await Promise.all([
    Promise.all(ins.map((i) => supabase.rpc('dia_actual', { p_inscripcion: i.id }).then(dato))),
    supabase.from('entregas').select('inscripcion_id, completada_en, actividad:actividades(dia)').in('inscripcion_id', ins.map((i) => i.id)).then(dato),
  ])
  return ins.map((i, k) => ({ ...i, dia: dias[k], entregas: entregas.filter((e) => e.inscripcion_id === i.id).map((e) => ({ completada_en: e.completada_en, dia: e.actividad?.dia })) }))
})

/** Inscribe a una persona que ya entró al portal alguna vez (su perfil existe). */
export const inscribirPorCorreo = lanzar(async (retoId, correo) => {
  const email = correo.trim().toLowerCase()
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Escribe un correo válido.')
  const p = dato(await supabase.from('perfiles').select('id, nombre').ilike('email', email).maybeSingle())
  if (!p) throw new Error('Esa persona aún no ha entrado al portal. Pídele que inicie sesión una vez con ese correo y vuelve a intentarlo.')
  const ya = dato(await supabase.from('inscripciones').select('id, estado').eq('reto_id', retoId).eq('alumno_id', p.id).maybeSingle())
  if (ya) {
    if (ya.estado === 'cancelada') { dato(await supabase.from('inscripciones').update({ estado: 'activa' }).eq('id', ya.id).select('id')); return { nombre: p.nombre, reactivada: true } }
    throw new Error('Esa persona ya está en el reto.')
  }
  dato(await supabase.from('inscripciones').insert({ reto_id: retoId, alumno_id: p.id, origen: 'manual' }).select('id'))
  return { nombre: p.nombre }
})
export const cambiarInscripcion = lanzar(async (id, estado) => dato(await supabase.from('inscripciones').update({ estado }).eq('id', id).select('id')))

// ---------- anuncios ----------
export const listarAnuncios = lanzar(async () => dato(await supabase.from('anuncios').select('id, titulo, mensaje, destino, enlace, reto_id, creado, push_enviado, reto:retos(titulo)').order('creado', { ascending: false }).limit(50)))
export const crearAnuncio = lanzar(async (fila) => dato(await supabase.from('anuncios').insert(fila).select('id').single()))
export const borrarAnuncio = lanzar(async (id) => dato(await supabase.from('anuncios').delete().eq('id', id).select('id')))

/** Manda la notificación push del anuncio (la función Edge verifica el permiso con tu sesión). */
export async function notificarAnuncio(id, reenviar = false) {
  const { data, error } = await supabase.functions.invoke('enviar-anuncio', { body: { anuncio_id: id, reenviar } })
  if (error) {
    let cuerpo = null
    try { cuerpo = await error.context?.json?.() } catch { /* sin cuerpo */ }
    if (cuerpo?.error === 'ya_enviado') throw Object.assign(new Error('Este anuncio ya se notificó.'), { yaEnviado: true })
    throw new Error(cuerpo?.error || 'No se pudo enviar la notificación.')
  }
  return data
}
