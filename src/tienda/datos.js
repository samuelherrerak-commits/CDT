import { supabase } from '../lib/supabase'

const dato = ({ data, error }) => { if (error) throw new Error(error.message); return data }

// Lo que ve cualquiera (columnas públicas). Con sesión se agregan las instrucciones de pago y el reto que se desbloquea.
const PUBLICAS = 'id, slug, tipo, titulo, resumen, descripcion, portada_url, color, beneficios, temario, precio_centavos, moneda, destacado, orden'
const PRIVADAS = `${PUBLICAS}, reto_id, instrucciones_pago`

export async function listarProductos() {
  return dato(await supabase.from('productos').select(PUBLICAS).eq('publicado', true).order('orden').order('creado'))
}

/** Un producto y, si hay sesión, mi relación con él: ¿ya lo tengo? ¿tengo un pago en revisión? */
export async function cargarProducto(slug, uid) {
  const p = dato(await supabase.from('productos').select(uid ? PRIVADAS : PUBLICAS).eq('slug', slug).eq('publicado', true).maybeSingle())
  if (!p) return null
  if (!uid) return { producto: p, inscripcion: null, pedido: null, retoSlug: null }
  const [reto, ins, pedidos] = await Promise.all([
    p.reto_id ? supabase.from('retos').select('slug').eq('id', p.reto_id).maybeSingle().then(dato) : null,
    p.reto_id ? supabase.from('inscripciones').select('id, estado').eq('reto_id', p.reto_id).eq('alumno_id', uid).maybeSingle().then(dato) : null,
    supabase.from('pedidos').select('id, estado, referencia, creado').eq('producto_id', p.id).eq('alumno_id', uid).order('creado', { ascending: false }).limit(1).then(dato),
  ])
  const activa = ins && ['activa', 'completada', 'pausada'].includes(ins.estado) ? ins : null
  return { producto: p, inscripcion: activa, pedido: pedidos[0] || null, retoSlug: reto?.slug || null }
}

export async function reclamarGratis(slug) {
  return dato(await supabase.rpc('reclamar_gratis', { p_slug: slug }))
}

export async function crearPedido({ slug, metodo, referencia, nota }) {
  return dato(await supabase.rpc('crear_pedido', { p_slug: slug, p_metodo: metodo, p_referencia: referencia, p_nota: nota || null }))
}

// ---- administración de pedidos (solo rol admin; la base de datos lo exige) ----
export async function listarPedidos() {
  return dato(await supabase.from('pedidos')
    .select('id, estado, monto_centavos, moneda, metodo, referencia, nota, creado, resuelto_en, producto:productos(titulo), alumno:perfiles!pedidos_alumno_id_fkey(nombre, email)')
    .order('creado', { ascending: false }).limit(200))
}

export async function resolverPedido(id, aprobar) {
  dato(await supabase.rpc('resolver_pedido', { p_id: id, p_aprobar: aprobar }))
}

export async function contarPendientes() {
  const { count, error } = await supabase.from('pedidos').select('id', { count: 'exact', head: true }).eq('estado', 'pendiente')
  if (error) throw new Error(error.message)
  return count || 0
}
