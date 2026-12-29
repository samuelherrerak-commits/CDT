import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Clock, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Enlace, navegar } from '../lib/router'
import { precio } from '../lib/dinero'
import { cargarProducto, crearPedido, reclamarGratis } from './datos'
import Portada, { ETIQUETA } from './Portada'

const METODOS = ['Pago móvil', 'Zelle', 'Transferencia', 'Otro']
const campo = 'w-full rounded-xl bg-zinc-200/70 px-4 py-3.5 text-[16px] outline-none ring-1 ring-transparent transition-shadow placeholder:text-zinc-400 focus:bg-zinc-50 focus:ring-brand'

function Pago({ producto, onListo }) {
  const [form, setForm] = useState({ metodo: '', referencia: '', nota: '' })
  const [enviando, setEnviando] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function enviar(e) {
    e.preventDefault()
    setEnviando(true)
    try { await crearPedido({ slug: producto.slug, ...form }); toast.success('Recibimos tu pago. Lo revisamos y te damos acceso.'); onListo() }
    catch (err) { toast.error(err.message) }
    finally { setEnviando(false) }
  }

  return (
    <form onSubmit={enviar} className="mt-5 space-y-4 border-t border-zinc-300 pt-5">
      <div>
        <p className="text-sm font-medium">1. Haz el pago de {precio(producto.precio_centavos, producto.moneda)}</p>
        <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-zinc-600">{producto.instrucciones_pago || 'Escríbenos para recibir los datos de pago.'}</p>
      </div>
      <fieldset>
        <legend className="text-sm font-medium">2. Cuéntanos cómo pagaste</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {METODOS.map((m) => (
            <label key={m} className={`btn-press cursor-pointer rounded-full px-4 py-2 text-sm ring-1 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand ${form.metodo === m ? 'bg-zinc-900 text-zinc-100 ring-zinc-900' : 'ring-zinc-300 hover:bg-zinc-200'}`}>
              <input type="radio" name="metodo" value={m} checked={form.metodo === m} onChange={set('metodo')} className="sr-only" required />{m}
            </label>
          ))}
        </div>
      </fieldset>
      <input aria-label="Número de referencia del pago" className={campo} placeholder="Número de referencia" value={form.referencia} onChange={set('referencia')} required minLength={3} maxLength={80} />
      <input aria-label="Nota (opcional)" className={campo} placeholder="Nota (opcional)" value={form.nota} onChange={set('nota')} maxLength={300} />
      <button disabled={enviando} className="btn-press flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-deep font-medium text-white hover:bg-brand-deep/90 disabled:opacity-60">
        {enviando && <Loader2 className="size-4 animate-spin" aria-hidden />}Ya pagué: avisar
      </button>
    </form>
  )
}

/** Página de un producto: pública (sin sesión) o con sesión. La compra y el acceso dependen de en qué estado estoy. */
export default function Producto({ slug, session }) {
  const [datos, setDatos] = useState(undefined) // undefined cargando · null no existe
  const [error, setError] = useState('')
  const [uniendo, setUniendo] = useState(false)
  const [pagando, setPagando] = useState(false)

  const cargar = useCallback(async () => {
    try { setDatos(await cargarProducto(slug, session?.id)); setError('') } catch (e) { setError(e.message) }
  }, [slug, session?.id])
  useEffect(() => { setDatos(undefined); cargar() }, [cargar])
  useEffect(() => { if (datos?.producto) document.title = `${datos.producto.titulo} · Centro MTH` }, [datos])

  if (error && !datos) return <p role="alert" className="text-sm text-brand-deep">No se pudo cargar: {error}</p>
  if (datos === undefined) return <p className="text-sm text-zinc-500">Cargando…</p>
  if (datos === null) return (
    <div><h1 className="text-3xl font-medium">Ese producto no existe</h1><Enlace href="/" className="mt-4 inline-block text-brand-deep underline underline-offset-4">Ver los productos</Enlace></div>
  )

  const { producto: p, inscripcion, pedido, retoSlug } = datos
  const gratis = p.precio_centavos === 0
  const revision = pedido?.estado === 'pendiente'

  async function unir() {
    setUniendo(true)
    try { await reclamarGratis(p.slug); navegar(`/retos/${retoSlug}/hoy`) }
    catch (e) { toast.error(e.message); setUniendo(false) }
  }
  const entrar = () => { sessionStorage.setItem('mth:next', `/p/${p.slug}`); navegar('/entrar') }

  let accion
  if (inscripcion) {
    accion = <p className="text-[15px] text-zinc-600">Ya tienes este producto.</p>
  } else if (!session) {
    accion = <button onClick={entrar} className="btn-press flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-deep font-medium text-white hover:bg-brand-deep/90">{gratis ? 'Entrar para unirme' : 'Entrar para comprar'} <ArrowRight className="size-4" aria-hidden /></button>
  } else if (gratis) {
    accion = <button onClick={unir} disabled={uniendo} className="btn-press flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-deep font-medium text-white hover:bg-brand-deep/90 disabled:opacity-60">{uniendo && <Loader2 className="size-4 animate-spin" aria-hidden />}Unirme gratis</button>
  } else if (revision) {
    accion = <div className="flex items-start gap-3 rounded-2xl bg-ochre/25 p-4 text-[15px]"><Clock className="mt-0.5 size-5 shrink-0" aria-hidden /><p>Estamos revisando tu pago (ref. {pedido.referencia}). Cuando lo aprobemos, el acceso aparece en tu inicio.</p></div>
  } else if (!pagando) {
    accion = (
      <>
        {pedido?.estado === 'rechazado' && <p role="alert" className="mb-3 rounded-2xl bg-brand-tint p-4 text-[15px] text-brand-deep">No pudimos confirmar tu pago anterior. Puedes intentarlo de nuevo con otra referencia.</p>}
        <button onClick={() => setPagando(true)} className="btn-press flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-deep font-medium text-white hover:bg-brand-deep/90">Comprar <ArrowRight className="size-4" aria-hidden /></button>
      </>
    )
  } else {
    accion = <Pago producto={p} onListo={() => { setPagando(false); cargar() }} />
  }

  return (
    <article>
      <Enlace href={session ? '/' : '/#productos'} className="btn-press inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" aria-hidden />{session ? 'Inicio' : 'Productos'}</Enlace>

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-14">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.16em] text-brand-deep">{ETIQUETA[p.tipo] || 'Producto'}</p>
          <h1 className="mt-3 text-balance text-[clamp(2.5rem,6vw,4.5rem)] font-semibold leading-[0.98] tracking-tight">{p.titulo}</h1>
          {p.resumen && <p className="mt-4 text-xl text-zinc-600 text-pretty">{p.resumen}</p>}
          {p.portada_url && <div className="mt-8 aspect-[16/9] max-w-2xl"><Portada producto={p} grande /></div>}

          {p.descripcion && <section className="mt-12" aria-labelledby="desc"><h2 id="desc" className="text-2xl font-medium">De qué se trata</h2><p className="mt-3 max-w-prose whitespace-pre-line text-[17px] leading-relaxed text-zinc-700 text-pretty">{p.descripcion}</p></section>}

          {p.beneficios?.length > 0 && (
            <section className="mt-12" aria-labelledby="inc"><h2 id="inc" className="text-2xl font-medium">Qué incluye</h2>
              <ul className="mt-4 space-y-3">{p.beneficios.map((b) => <li key={b} className="flex items-start gap-3 text-[17px] text-zinc-700"><span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-teal text-white"><Check className="size-3" aria-hidden /></span>{b}</li>)}</ul>
            </section>
          )}

          {p.temario?.length > 0 && (
            <section className="mt-12" aria-labelledby="tem"><h2 id="tem" className="text-2xl font-medium">Temario</h2>
              <ol className="mt-4 divide-y divide-zinc-300 border-y border-zinc-300">
                {p.temario.map((t, i) => (
                  <li key={t.titulo} className="grid gap-1 py-5 sm:grid-cols-[3rem_minmax(0,1fr)] sm:gap-4">
                    <span className="tnum text-sm text-zinc-500 sm:pt-1.5">0{i + 1}</span>
                    <div><p className="text-xl font-medium" style={{ fontFamily: 'var(--font-display)' }}>{t.titulo}</p>{t.dias && <p className="mt-0.5 text-sm text-zinc-500">{t.dias}</p>}{t.detalle && <p className="mt-2 max-w-prose text-[15px] leading-relaxed text-zinc-600 text-pretty">{t.detalle}</p>}</div>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start" aria-label="Acceso al producto">
          <div className="rounded-3xl bg-zinc-50 p-6 ring-1 ring-zinc-300 sm:p-7">
            <p className="tnum text-5xl font-semibold tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>{precio(p.precio_centavos, p.moneda)}</p>
            {!gratis && <p className="mt-1 text-sm text-zinc-500">Pago único · {p.moneda}</p>}
            <div className="mt-6">{accion}</div>
            {inscripcion && retoSlug && <Enlace href={`/retos/${retoSlug}/hoy`} className="btn-press mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-deep font-medium text-white hover:bg-brand-deep/90">Ir a mi actividad de hoy <ArrowRight className="size-4" aria-hidden /></Enlace>}
          </div>
        </aside>
      </div>
    </article>
  )
}
