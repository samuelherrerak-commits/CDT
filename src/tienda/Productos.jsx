import { useCallback, useEffect, useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { precio } from '../lib/dinero'
import { Enlace } from '../lib/router'
import { guardarProducto, listarProductosAdmin, listarRetosParaProducto } from './datos'

const campo = 'w-full rounded-2xl bg-zinc-100 px-4 py-3 text-[16px] outline-none ring-1 ring-transparent transition-shadow placeholder:text-zinc-400 focus:bg-white focus:ring-brand'
const TIPOS = [['reto', 'Reto'], ['curso', 'Curso'], ['taller', 'Taller'], ['ejercicio', 'Ejercicio']]
const COLORES = [['brand', 'Naranja'], ['teal', 'Verde azulado'], ['ochre', 'Ocre'], ['dusk', 'Azul'], ['ink', 'Oscuro']]
const MONEDAS = ['USD', 'EUR', 'VES', 'COP']

const vacio = { slug: '', tipo: 'reto', titulo: '', resumen: '', descripcion: '', precio: '', moneda: 'USD', duracion_dias: '', color: 'brand', portada_url: '', beneficios: '', instrucciones_pago: '', reto_id: '', publicado: false, destacado: false, orden: '0' }
const aForm = (p) => ({
  slug: p.slug, tipo: p.tipo, titulo: p.titulo, resumen: p.resumen || '', descripcion: p.descripcion || '',
  precio: p.precio_centavos ? String(p.precio_centavos / 100) : '', moneda: p.moneda, duracion_dias: p.duracion_dias ? String(p.duracion_dias) : '',
  color: p.color, portada_url: p.portada_url || '', beneficios: (p.beneficios || []).join('\n'), instrucciones_pago: p.instrucciones_pago || '',
  reto_id: p.reto_id || '', publicado: !!p.publicado, destacado: !!p.destacado, orden: String(p.orden ?? 0),
})
const slugDe = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)

/** Convierte el formulario en la fila de la base. Devuelve { error } si algo no es válido. */
export function aFila(f, creando) {
  const titulo = f.titulo.trim()
  if (!titulo) return { error: 'Escribe el nombre del reto.' }
  const slug = f.slug.trim()
  if (creando && !/^[a-z0-9-]{3,60}$/.test(slug)) return { error: 'La dirección usa solo letras minúsculas, números y guiones (3 a 60 caracteres).' }
  const p = f.precio.trim() === '' ? 0 : Number(f.precio.replace(',', '.'))
  if (!Number.isFinite(p) || p < 0) return { error: 'El precio debe ser un número, o vacío si es gratis.' }
  const dur = f.duracion_dias.trim() === '' ? null : Number(f.duracion_dias)
  if (dur !== null && (!Number.isInteger(dur) || dur < 1 || dur > 3650)) return { error: 'La duración son días enteros, de 1 en adelante.' }
  const orden = f.orden.trim() === '' ? 0 : Number(f.orden)
  if (!Number.isInteger(orden)) return { error: 'El orden es un número entero.' }
  const fila = {
    tipo: f.tipo, titulo, resumen: f.resumen.trim() || null, descripcion: f.descripcion.trim() || null,
    precio_centavos: Math.round(p * 100), moneda: f.moneda, duracion_dias: dur, color: f.color, portada_url: f.portada_url.trim() || null,
    beneficios: f.beneficios.split('\n').map((l) => l.trim()).filter(Boolean), instrucciones_pago: f.instrucciones_pago.trim() || null,
    reto_id: f.reto_id || null, publicado: f.publicado, destacado: f.destacado, orden,
  }
  if (creando) fila.slug = slug
  return { fila }
}

function Etiqueta({ texto, ayuda, children }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-zinc-700">{texto}</span>
      {children}
      {ayuda && <span className="mt-1.5 block text-[13px] text-zinc-500">{ayuda}</span>}
    </label>
  )
}

function Formulario({ inicial, retos, creando, onGuardado, onCancelar }) {
  const [f, setF] = useState(inicial)
  const [guardando, setGuardando] = useState(false)
  const [tocoSlug, setTocoSlug] = useState(false)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  function cambiaTitulo(e) {
    const titulo = e.target.value
    setF((x) => ({ ...x, titulo, slug: creando && !tocoSlug ? slugDe(titulo) : x.slug }))
  }
  async function enviar(e) {
    e.preventDefault()
    const { fila, error } = aFila(f, creando)
    if (error) return toast.error(error)
    setGuardando(true)
    try { await guardarProducto(creando ? null : inicial.id, fila); toast.success('Reto guardado.'); onGuardado() }
    catch (err) { toast.error(err.message) }
    finally { setGuardando(false) }
  }

  return (
    <form onSubmit={enviar} className="tarjeta mt-6 space-y-5 p-5 sm:p-8" aria-label={creando ? 'Nuevo reto' : `Editar ${inicial.titulo}`}>
      <Etiqueta texto="Nombre"><input required value={f.titulo} onChange={cambiaTitulo} className={`${campo} mt-1.5`} placeholder="Reto de la Gratitud 2026" /></Etiqueta>
      {creando && (
        <Etiqueta texto="Dirección en el sitio" ayuda={`Quedará en /p/${f.slug || '…'}. No se puede cambiar después.`}>
          <input required value={f.slug} onChange={(e) => { setTocoSlug(true); set('slug')(e) }} className={`${campo} mt-1.5`} placeholder="reto-gratitud-2026" />
        </Etiqueta>
      )}
      <Etiqueta texto="Frase corta" ayuda="Sale en la tarjeta de la landing."><input value={f.resumen} onChange={set('resumen')} className={`${campo} mt-1.5`} placeholder="28 días para practicar el agradecimiento" /></Etiqueta>
      <Etiqueta texto="Descripción" ayuda="El texto largo de la página del producto."><textarea value={f.descripcion} onChange={set('descripcion')} rows={5} className={`${campo} mt-1.5`} /></Etiqueta>
      <Etiqueta texto="Qué incluye" ayuda="Una línea por punto."><textarea value={f.beneficios} onChange={set('beneficios')} rows={4} className={`${campo} mt-1.5`} placeholder={'Una actividad guiada cada día\nResumen al terminar cada día'} /></Etiqueta>

      <div className="grid gap-5 sm:grid-cols-3">
        <Etiqueta texto="Precio" ayuda="Vacío = gratis."><input inputMode="decimal" value={f.precio} onChange={set('precio')} className={`${campo} mt-1.5`} placeholder="0" /></Etiqueta>
        <Etiqueta texto="Moneda"><select value={f.moneda} onChange={set('moneda')} className={`${campo} mt-1.5`}>{MONEDAS.map((m) => <option key={m}>{m}</option>)}</select></Etiqueta>
        <Etiqueta texto="Duración (días)"><input inputMode="numeric" value={f.duracion_dias} onChange={set('duracion_dias')} className={`${campo} mt-1.5`} placeholder="28" /></Etiqueta>
      </div>

      <Etiqueta texto="Cómo se paga" ayuda="Lo ve quien inicia sesión y va a comprar: cuenta, referencia, método. Solo hace falta si cobras.">
        <textarea value={f.instrucciones_pago} onChange={set('instrucciones_pago')} rows={3} className={`${campo} mt-1.5`} />
      </Etiqueta>
      <Etiqueta texto="Contenido que se abre al comprar" ayuda="Al aprobar el pago, la persona entra a este contenido (las actividades de cada día).">
        <select value={f.reto_id} onChange={set('reto_id')} className={`${campo} mt-1.5`}>
          <option value="">Ninguno</option>
          {retos.map((r) => <option key={r.id} value={r.id}>{r.titulo}</option>)}
        </select>
      </Etiqueta>

      <div className="grid gap-5 sm:grid-cols-3">
        <Etiqueta texto="Tipo"><select value={f.tipo} onChange={set('tipo')} className={`${campo} mt-1.5`}>{TIPOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Etiqueta>
        <Etiqueta texto="Color de la portada"><select value={f.color} onChange={set('color')} className={`${campo} mt-1.5`}>{COLORES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Etiqueta>
        <Etiqueta texto="Orden" ayuda="Menor sale primero."><input inputMode="numeric" value={f.orden} onChange={set('orden')} className={`${campo} mt-1.5`} /></Etiqueta>
      </div>
      <Etiqueta texto="Foto de portada (dirección de la imagen)" ayuda="Opcional. Sin foto se usa el color."><input value={f.portada_url} onChange={set('portada_url')} className={`${campo} mt-1.5`} placeholder="https://…" /></Etiqueta>

      <div className="flex flex-wrap gap-x-8 gap-y-3">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[16px]"><input type="checkbox" checked={f.publicado} onChange={set('publicado')} className="size-5 accent-brand-deep" />Publicado en el catálogo</label>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[16px]"><input type="checkbox" checked={f.destacado} onChange={set('destacado')} className="size-5 accent-brand-deep" />Destacado</label>
      </div>

      <div className="flex flex-wrap gap-3 pt-1">
        <button type="submit" disabled={guardando} className="btn-primario px-8 disabled:opacity-60">{guardando && <Loader2 className="size-4 animate-spin" aria-hidden />}Guardar</button>
        <button type="button" onClick={onCancelar} className="btn-suave">Cancelar</button>
      </div>
    </form>
  )
}

/** Retos y ejercicios de MTH (el catálogo): qué se vende, a qué precio, por cuánto tiempo y qué reto desbloquea. */
export default function Productos() {
  const [lista, setLista] = useState(null)
  const [retos, setRetos] = useState([])
  const [error, setError] = useState('')
  const [editando, setEditando] = useState(null) // null | 'nuevo' | id

  const cargar = useCallback(async () => {
    try { const [p, r] = await Promise.all([listarProductosAdmin(), listarRetosParaProducto()]); setLista(p); setRetos(r); setError('') }
    catch (e) { setError(e.message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])
  const terminado = () => { setEditando(null); cargar() }
  const actual = lista?.find((p) => p.id === editando)

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-medium sm:text-5xl">Retos</h1>
          <p className="mt-2 max-w-prose text-[17px] text-zinc-600">Los retos y ejercicios de MTH, a la venta o gratis. Los publicados aparecen en el catálogo de la landing.</p>
        </div>
        {!editando && lista && <button onClick={() => setEditando('nuevo')} className="btn-primario"><Plus className="size-4" aria-hidden />Nuevo reto</button>}
      </div>

      {error && <p role="alert" className="mt-6 text-sm text-brand-deep">{/permission|row-level/i.test(error) ? 'Esta sección es solo para administradores.' : `No se pudo cargar: ${error}`}</p>}
      {!lista && !error && <p className="mt-6 text-sm text-zinc-500">Cargando…</p>}

      {editando === 'nuevo' && <Formulario key="nuevo" inicial={vacio} retos={retos} creando onGuardado={terminado} onCancelar={() => setEditando(null)} />}
      {actual && <Formulario key={actual.id} inicial={{ ...aForm(actual), id: actual.id, titulo: actual.titulo }} retos={retos} creando={false} onGuardado={terminado} onCancelar={() => setEditando(null)} />}

      {lista && !editando && (
        lista.length === 0
          ? <p className="tarjeta-sm mt-8 p-6 text-[16px] text-zinc-600">Aún no hay retos. Crea el primero con “Nuevo reto”.</p>
          : (
            <ul className="mt-8 space-y-3">
              {lista.map((p) => (
                <li key={p.id} className="tarjeta flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xl font-medium" style={{ fontFamily: 'var(--font-display)' }}>{p.titulo}</p>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${p.publicado ? 'bg-[#DCEBEC] text-zinc-800' : 'bg-zinc-200 text-zinc-600'}`}>{p.publicado ? 'Publicado' : 'Borrador'}</span>
                    </div>
                    <p className="tnum mt-1 text-[15px] text-zinc-600">{precio(p.precio_centavos, p.moneda)}{p.duracion_dias ? ` · ${p.duracion_dias} días` : ''} · <Enlace href={`/p/${p.slug}`} className="underline underline-offset-2 hover:text-brand-deep">/p/{p.slug}</Enlace></p>
                    {p.precio_centavos > 0 && !p.instrucciones_pago && <p className="mt-1 text-[13px] text-brand-deep">Falta escribir cómo se paga.</p>}
                  </div>
                  <button onClick={() => setEditando(p.id)} className="btn-suave btn-chico shrink-0" aria-label={`Editar ${p.titulo}`}>Editar</button>
                </li>
              ))}
            </ul>
          )
      )}
    </div>
  )
}
