import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, Send } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '../../lib/api'

const campo = 'w-full rounded-xl bg-zinc-200/70 px-4 py-3 text-[16px] outline-none ring-1 ring-transparent transition-shadow placeholder:text-zinc-400 focus:bg-zinc-50 focus:ring-brand'
const fecha = (iso) => { const d = new Date(iso); return Number.isNaN(+d) ? '' : new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(d) }

/** Redactar un anuncio: queda en el centro y, si se quiere, llega como notificación push (OneSignal). */
export default function Anuncios() {
  const [form, setForm] = useState({ titulo: '', mensaje: '', destino: 'todos', enlace: '', push: true })
  const [lista, setLista] = useState(null)
  const [ejercicios, setEjercicios] = useState([])
  const [pushOk, setPushOk] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const cargar = useCallback(async () => {
    try {
      const [a, e] = await Promise.all([api('admin_anuncios'), api('admin_ejercicios')])
      setLista(a.anuncios); setPushOk(a.pushConfigurado); setEjercicios(e.ejercicios.filter((x) => x.estado === 'publicado'))
    } catch (err) { toast.error(err.message) }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  async function enviar(e) {
    e.preventDefault()
    setEnviando(true)
    try {
      const r = await api('admin_anuncio', form)
      if (!form.push) toast.success('Anuncio publicado en el centro')
      else if (r.push.enviado) toast.success('Anuncio publicado y notificación enviada')
      else toast.warning(`Publicado en el centro, pero sin notificación: ${r.push.motivo}`, { duration: 9000 })
      setForm((f) => ({ ...f, titulo: '', mensaje: '', enlace: '' }))
      cargar()
    } catch (err) { toast.error(err.message) } finally { setEnviando(false) }
  }

  return (
    <div className="grid gap-x-14 gap-y-12 xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <form onSubmit={enviar} className="space-y-4">
        {!pushOk && (
          <p className="flex gap-3 rounded-2xl bg-brand-tint/60 p-4 text-sm leading-relaxed text-zinc-800 ring-1 ring-brand/20">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-brand-deep" aria-hidden />
            <span>OneSignal todavía no está configurado en el servidor: los anuncios se publican en el centro pero no llegan como notificación. Pasos en el README.</span>
          </p>
        )}
        <label className="block text-sm text-zinc-600">Título
          <input className={`${campo} mt-1.5`} value={form.titulo} onChange={set('titulo')} maxLength={80} required placeholder="Ej.: Nuevo ejercicio disponible" />
        </label>
        <label className="block text-sm text-zinc-600">Mensaje
          <textarea className={`${campo} mt-1.5 min-h-28 resize-y`} value={form.mensaje} onChange={set('mensaje')} maxLength={500} required placeholder="Lo que quieres decirles" />
          <span className="tnum mt-1 block text-right text-xs text-zinc-400">{form.mensaje.length}/500</span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm text-zinc-600">Para
            <select className={`${campo} mt-1.5`} value={form.destino} onChange={set('destino')}>
              <option value="todos">Todas las personas</option>
              <option value="alumnos">Solo alumnos</option>
            </select>
          </label>
          <label className="block text-sm text-zinc-600">Al tocarlo abre
            <select className={`${campo} mt-1.5`} value={form.enlace} onChange={set('enlace')}>
              <option value="">El inicio del centro</option>
              {ejercicios.filter((x) => !x.url).map((x) => <option key={x.id} value={`/e/${x.id}`}>{x.titulo}</option>)}
            </select>
          </label>
        </div>
        <label className="flex items-start gap-3 py-1 text-[15px]">
          <input type="checkbox" checked={form.push} onChange={set('push')} className="mt-1 size-4 accent-[var(--color-brand-deep)]" />
          <span>Enviar también como notificación<span className="block text-sm text-zinc-500">Llega al teléfono o la computadora de quienes activaron los avisos.</span></span>
        </label>
        <button disabled={enviando} className="btn-press flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-deep font-medium text-white disabled:opacity-60 sm:w-auto sm:px-6">
          <Send className="size-4" aria-hidden />{enviando ? 'Enviando…' : form.push ? 'Publicar y notificar' : 'Publicar'}
        </button>
      </form>

      <section className="min-w-0">
        <h2 className="text-xl font-medium">Anuncios anteriores</h2>
        {!lista && <p className="mt-3 text-sm text-zinc-500">Cargando…</p>}
        {lista?.length === 0 && <p className="mt-3 text-sm text-zinc-500">Todavía no has publicado anuncios.</p>}
        <ul className="mt-3 divide-y divide-zinc-300 border-y border-zinc-300">
          {lista?.map((a) => (
            <li key={a.id} className="py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="font-medium">{a.titulo}</p>
                <p className="tnum text-xs text-zinc-500">{fecha(a.fecha)} · {a.destino === 'alumnos' ? 'solo alumnos' : 'todas las personas'}{a.push === 'enviado' ? ' · con notificación' : ''}</p>
              </div>
              <p className="mt-1 whitespace-pre-line break-words text-[15px] leading-relaxed text-zinc-600">{a.mensaje}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
