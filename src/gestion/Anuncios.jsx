import { useCallback, useEffect, useState } from 'react'
import { Bell, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { borrarAnuncio, crearAnuncio, listarAnuncios, listarRetosGestion, notificarAnuncio } from './datos'
import { Cargando, Etiqueta, campo, fechaCorta } from './ui'

const DESTINOS = [['todos', 'Todas las personas del portal'], ['alumnos', 'Solo alumnos'], ['reto', 'Quienes están en un reto']]

/** Texto de lo que pasó al notificar (solo conteos, nunca correos). */
export function resultadoPush(r) {
  if (!r.destinatarios) return 'No hay a quién notificar con ese destino.'
  const partes = []
  if (r.enviados) partes.push(`salió a ${r.enviados} ${r.enviados === 1 ? 'persona' : 'personas'}`)
  if (r.sin_dispositivo) partes.push(`${r.sin_dispositivo} no tienen avisos activados`)
  if (r.fallidos) partes.push(`${r.fallidos} fallaron`)
  return `Notificación: ${partes.join(', ')}.`
}

export default function Anuncios() {
  const [lista, setLista] = useState(null)
  const [retos, setRetos] = useState([])
  const [error, setError] = useState('')
  const [f, setF] = useState({ titulo: '', mensaje: '', destino: 'todos', reto_id: '', enlace: '', push: true })
  const [enviando, setEnviando] = useState(false)
  const [borrar, setBorrar] = useState('')
  const [notificando, setNotificando] = useState('')

  const cargar = useCallback(async () => { try { setLista(await listarAnuncios()); setError('') } catch (e) { setError(e.message) } }, [])
  useEffect(() => { cargar(); listarRetosGestion().then(setRetos).catch(() => {}) }, [cargar])
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  async function publicar(e) {
    e.preventDefault()
    const enlace = f.enlace.trim()
    if (enlace && !/^https:\/\//.test(enlace)) return toast.error('El enlace debe empezar con https://')
    if (f.destino === 'reto' && !f.reto_id) return toast.error('Elige el reto.')
    setEnviando(true)
    let creado
    try {
      creado = await crearAnuncio({ titulo: f.titulo.trim(), mensaje: f.mensaje.trim(), destino: f.destino, reto_id: f.destino === 'reto' ? f.reto_id : null, enlace: enlace || null })
      setF((x) => ({ ...x, titulo: '', mensaje: '', enlace: '' }))
      toast.success('Anuncio publicado.')
    } catch (err) { toast.error(err.message); setEnviando(false); return }
    if (f.push) {
      try { toast(resultadoPush(await notificarAnuncio(creado.id))) }
      catch (err) { toast.error(`El anuncio quedó publicado, pero no se pudo notificar: ${err.message}`) }
    }
    setEnviando(false); await cargar()
  }
  async function reenviar(a) {
    setNotificando(a.id)
    try { toast(resultadoPush(await notificarAnuncio(a.id, !!a.push_enviado))); await cargar() }
    catch (err) { toast.error(err.message) } finally { setNotificando('') }
  }
  async function quitar(id) {
    if (borrar !== id) { setBorrar(id); return }
    try { await borrarAnuncio(id); toast.success('Anuncio eliminado.'); setBorrar(''); await cargar() } catch (e) { toast.error(e.message) }
  }

  return (
    <div>
      <h1 className="text-4xl font-medium sm:text-5xl">Anuncios</h1>
      <p className="mt-2 max-w-prose text-[17px] text-zinc-600">Aparecen en el inicio de cada persona y, si quieres, le llegan como notificación al celular.</p>

      <form onSubmit={publicar} className="tarjeta mt-8 space-y-5 p-5 sm:p-8" aria-label="Nuevo anuncio">
        <Etiqueta texto="Título"><input required maxLength={120} value={f.titulo} onChange={set('titulo')} className={`${campo} mt-1.5`} placeholder="Hoy hay clase en vivo" /></Etiqueta>
        <Etiqueta texto="Mensaje"><textarea required maxLength={1000} rows={3} value={f.mensaje} onChange={set('mensaje')} className={`${campo} mt-1.5`} /></Etiqueta>
        <div className="grid gap-5 sm:grid-cols-2">
          <Etiqueta texto="Para quién"><select value={f.destino} onChange={set('destino')} className={`${campo} mt-1.5`}>{DESTINOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Etiqueta>
          {f.destino === 'reto' && <Etiqueta texto="Reto"><select required value={f.reto_id} onChange={set('reto_id')} className={`${campo} mt-1.5`}><option value="">Elige un reto</option>{retos.map((r) => <option key={r.id} value={r.id}>{r.titulo}</option>)}</select></Etiqueta>}
        </div>
        <Etiqueta texto="Enlace (opcional)" ayuda="Al tocar la notificación se abre este enlace; si lo dejas vacío, abre el portal."><input value={f.enlace} onChange={set('enlace')} className={`${campo} mt-1.5`} placeholder="https://…" /></Etiqueta>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[16px]"><input type="checkbox" checked={f.push} onChange={set('push')} className="size-5 accent-brand-deep" />Avisar también por notificación al celular</label>
        <button type="submit" disabled={enviando} className="btn-primario px-8">{enviando && <Loader2 className="size-4 animate-spin" aria-hidden />}{f.push ? 'Publicar y notificar' : 'Publicar'}</button>
      </form>

      <h2 className="mt-10 text-2xl font-medium">Publicados</h2>
      {!lista ? <Cargando error={error} /> : lista.length === 0 ? <p className="tarjeta-sm mt-4 p-6 text-[16px] text-zinc-600">Aún no hay anuncios.</p> : (
        <ul className="mt-4 space-y-3">
          {lista.map((a) => (
            <li key={a.id} className="tarjeta p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-lg font-medium" style={{ fontFamily: 'var(--font-display)' }}>{a.titulo}</p>
                  <p className="mt-0.5 text-[13px] text-zinc-500">{fechaCorta(a.creado)} · {a.destino === 'reto' ? a.reto?.titulo || 'Un reto' : a.destino === 'alumnos' ? 'Alumnos' : 'Todos'} · {a.push_enviado ? 'Notificado' : 'Sin notificación'}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => reenviar(a)} disabled={notificando === a.id} className="btn-suave btn-chico">{notificando === a.id ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Bell className="size-4" aria-hidden />}{a.push_enviado ? 'Volver a notificar' : 'Notificar'}</button>
                  <button type="button" onClick={() => quitar(a.id)} aria-label={borrar === a.id ? `Confirmar: eliminar el anuncio ${a.titulo}` : `Eliminar el anuncio ${a.titulo}`} className={borrar === a.id ? 'btn-primario btn-chico' : 'btn-suave btn-chico'}>{borrar === a.id ? 'Confirmar' : <Trash2 className="size-4" aria-hidden />}</button>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-[16px] text-zinc-700 text-pretty">{a.mensaje}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
