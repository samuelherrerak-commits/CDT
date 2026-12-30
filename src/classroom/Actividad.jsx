import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Flame, Headphones, Image as Imagen, Loader2, Moon } from 'lucide-react'
import { toast } from 'sonner'
import { cargarActividad, guardarEntrega } from './datos'
import { esOpcional, faltantes, mensajeRacha, rachaDe, respuestasIniciales, resumen } from './reglas'
import { Enlace } from '../lib/router'

const ease = [0.23, 1, 0.32, 1]
const campo = 'w-full rounded-2xl bg-zinc-100 px-4 py-3 text-[16px] outline-none ring-1 ring-transparent transition-shadow placeholder:text-zinc-400 focus:bg-white focus:ring-brand'

function Check1({ marcado, onChange, children }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-zinc-100 px-4 py-3.5 text-[16px] has-[:checked]:bg-[#DCEBEC]">
      <input type="checkbox" checked={marcado} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-5 accent-[var(--color-teal)]" />
      <span className="text-pretty">{children}</span>
    </label>
  )
}

/** Un renglón por cada elemento pedido; Enter pasa al siguiente. */
function Renglones({ valor, onChange, ejemplos, etiqueta }) {
  const lista = useRef(null)
  const siguiente = (e, i) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    const inputs = lista.current?.querySelectorAll('input')
    inputs?.[i + 1]?.focus()
  }
  return (
    <ol ref={lista} className="space-y-2">
      {valor.map((v, i) => (
        <li key={i} className="flex items-center gap-3">
          <span className="tnum w-6 shrink-0 text-right text-sm text-zinc-400" aria-hidden>{i + 1}</span>
          <input className={campo} aria-label={`${etiqueta}, ${i + 1} de ${valor.length}`} placeholder={ejemplos?.[i] ?? ''} value={v} enterKeyHint={i === valor.length - 1 ? 'done' : 'next'}
            onChange={(e) => onChange(valor.map((x, k) => (k === i ? e.target.value : x)))} onKeyDown={(e) => siguiente(e, i)} />
        </li>
      ))}
    </ol>
  )
}

function Paso({ paso, valor, set, n }) {
  return (
    <section className="tarjeta p-5 sm:p-7" aria-labelledby={`p${n}`}>
      <div className="flex items-baseline gap-3">
        <span className="tnum grid size-8 shrink-0 place-items-center rounded-full bg-brand-tint text-sm font-semibold text-brand-deep" aria-hidden>{n}</span>
        <h3 id={`p${n}`} className="text-xl font-medium text-balance">{paso.titulo}{esOpcional(paso) && <span className="ml-2 text-sm font-normal text-zinc-400">opcional</span>}</h3>
      </div>
      <div className="mt-3 space-y-3 sm:pl-10">
        {paso.ayuda && <p className="max-w-prose text-[15px] leading-relaxed text-zinc-600 text-pretty">{paso.ayuda}</p>}
        {paso.tipo === 'lista' && <Renglones valor={valor} onChange={set} etiqueta={paso.titulo} />}
        {paso.tipo === 'agradecer' && <Renglones valor={valor} onChange={set} ejemplos={paso.ejemplos} etiqueta={paso.titulo} />}
        {paso.tipo === 'reflexion' && <textarea className={`${campo} min-h-28 resize-y`} aria-label={paso.titulo} placeholder="Escribe aquí…" value={valor} onChange={(e) => set(e.target.value)} />}
        {paso.tipo === 'grupo' && (<><p className="text-[16px] leading-relaxed">{paso.pregunta}</p><textarea className={`${campo} min-h-24 resize-y`} aria-label={paso.pregunta} placeholder="Compartir con el grupo (opcional)" value={valor} onChange={(e) => set(e.target.value)} /></>)}
        {paso.tipo === 'encuesta' && (
          <div role="radiogroup" aria-label={paso.titulo} className="flex flex-wrap gap-2">
            {paso.opciones.map((o) => (
              <button key={o} type="button" role="radio" aria-checked={valor === o} onClick={() => set(o)}
                className={`btn-press min-h-11 rounded-full px-5 text-[15px] ring-1 ${valor === o ? 'bg-brand-deep text-white ring-brand-deep' : 'bg-white ring-zinc-300 hover:bg-zinc-100'}`}>{o}</button>
            ))}
          </div>
        )}
        {paso.tipo === 'lectura' && (<>{paso.texto && <p className="whitespace-pre-line rounded-2xl bg-zinc-100 p-5 text-[17px] leading-relaxed text-pretty" style={{ fontFamily: 'var(--font-display)' }}>{paso.texto}</p>}<Check1 marcado={valor} onChange={set}>Ya lo leí</Check1></>)}
        {paso.tipo === 'frase' && (<><p className="rounded-2xl bg-brand-tint p-5 text-xl leading-snug text-brand-deep text-balance" style={{ fontFamily: 'var(--font-display)' }}>«{paso.frase}»</p><Check1 marcado={valor} onChange={set}>La dije</Check1></>)}
        {paso.tipo === 'hacer' && <Check1 marcado={valor} onChange={set}>Ya lo hice</Check1>}
        {paso.tipo === 'nocturna' && (<div className="flex items-start gap-3 rounded-2xl bg-[#E4E7EF] p-4"><Moon className="mt-1 size-5 shrink-0 text-dusk" aria-hidden /><div className="min-w-0 flex-1"><p className="text-[15px] leading-relaxed text-zinc-700 text-pretty">Esto es para la noche. Puedes terminar tu día ahora y volver a marcarlo antes de dormir.</p><div className="mt-3"><Check1 marcado={valor} onChange={set}>Ya lo hice esta noche</Check1></div></div></div>)}
      </div>
    </section>
  )
}

const ICONOS = { audio: Headphones, imagen: Imagen }
// Solo se muestran archivos propios (ruta del sitio) o https; nunca esquemas raros ni rutas de otro dominio con //.
const urlSegura = (u) => typeof u === 'string' && (/^\/(?!\/)/.test(u) || /^https:\/\//.test(u))
const reducido = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`

/** Las láminas del día, una por pantalla: se desliza con el dedo, con las flechas o con el teclado. */
function Galeria({ imagenes }) {
  const ref = useRef(null)
  const [i, setI] = useState(0)
  const ir = (k) => {
    const el = ref.current
    if (el) el.scrollTo({ left: Math.max(0, Math.min(imagenes.length - 1, k)) * el.clientWidth, behavior: reducido() ? 'auto' : 'smooth' })
  }
  const alDeslizar = () => { const el = ref.current; if (el) setI(Math.round(el.scrollLeft / el.clientWidth)) }
  const tecla = (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); ir(i + 1) } else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(i - 1) } }
  return (
    <section aria-roledescription="carrusel" aria-label="Láminas del día" className="mt-7 max-w-[440px]">
      <div className="relative">
        <div ref={ref} onScroll={alDeslizar} onKeyDown={tecla} tabIndex={0}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-[28px] border-[3px] border-zinc-900 bg-zinc-100 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand [&::-webkit-scrollbar]:hidden">
          {imagenes.map((m, k) => (
            <img key={m.url} src={m.url} alt={m.alt || m.titulo} width="1080" height="1350" loading={k === 0 ? 'eager' : 'lazy'} decoding="async" draggable="false"
              aria-label={`${m.titulo}`} className="aspect-[4/5] w-full shrink-0 snap-center object-cover" />
          ))}
        </div>
        {imagenes.length > 1 && (<>
          <button type="button" onClick={() => ir(i - 1)} disabled={i === 0} aria-label="Lámina anterior"
            className="btn-press absolute left-2 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 shadow-md ring-1 ring-black/10 disabled:opacity-0 sm:grid"><ChevronLeft className="size-5" aria-hidden /></button>
          <button type="button" onClick={() => ir(i + 1)} disabled={i === imagenes.length - 1} aria-label="Lámina siguiente"
            className="btn-press absolute right-2 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 shadow-md ring-1 ring-black/10 disabled:opacity-0 sm:grid"><ChevronRight className="size-5" aria-hidden /></button>
        </>)}
      </div>
      {imagenes.length > 1 && (
        <div className="mt-3 flex items-center justify-between">
          <p className="tnum text-sm text-zinc-500" aria-live="polite">Lámina {i + 1} de {imagenes.length}</p>
          <div className="flex gap-1.5" aria-hidden>{imagenes.map((m, k) => <span key={m.url} className={`h-1.5 rounded-full transition-all duration-200 ${k === i ? 'w-5 bg-brand-deep' : 'w-1.5 bg-zinc-300'}`} />)}</div>
        </div>
      )}
    </section>
  )
}

function Medios({ medios }) {
  if (!medios?.length) return null
  const imagenes = medios.filter((m) => m.tipo === 'imagen' && urlSegura(m.url))
  const audios = medios.filter((m) => m.tipo === 'audio' && urlSegura(m.url))
  const otros = medios.filter((m) => !imagenes.includes(m) && !audios.includes(m))
  return (
    <div>
      {imagenes.length > 0 && <Galeria imagenes={imagenes} />}
      {audios.length > 0 && (
        <section className="mt-6 max-w-xl space-y-3" aria-label="Audios de Johanna">
          {audios.map((m) => (
            <figure key={m.url} className="tarjeta-sm p-4">
              <figcaption className="flex items-center gap-2 text-sm text-zinc-600"><Headphones className="size-4 shrink-0" aria-hidden />{m.titulo}{m.segundos > 0 && <span className="tnum text-zinc-400">· {mmss(m.segundos)}</span>}</figcaption>
              <audio controls preload="none" src={m.url} className="mt-2 w-full" />
            </figure>
          ))}
        </section>
      )}
      {otros.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-2" aria-label="Más material del día">
          {otros.map((m, i) => {
            const Icono = ICONOS[m.tipo] || Imagen
            const dentro = <><Icono className="size-4 shrink-0 text-zinc-500" aria-hidden />{m.titulo}{!m.url && <span className="text-zinc-400">· próximamente</span>}</>
            const cl = 'tarjeta-sm flex items-center gap-2 !rounded-full px-4 py-2 text-sm'
            return <li key={i}>{m.url && /^https:/.test(m.url) ? <a href={m.url} target="_blank" rel="noopener noreferrer" className={`${cl} hover:bg-zinc-200`}>{dentro}</a> : <span className={cl}>{dentro}</span>}</li>
          })}
        </ul>
      )}
    </div>
  )
}

function Resumen({ d, resp, onEditar }) {
  const { actividad, reto, dia: hoy } = d
  const r = resumen(actividad.pasos, resp)
  const hayMas = actividad.dia < reto.duracion_dias
  const dias = new Map(d.actividades.map((x) => [x.id, x.dia]))
  const seguidos = rachaDe(hoy, d.entregas.map((e) => ({ ...e, actividad: { dia: dias.get(e.actividad_id) } })), actividad.dia)
  const lista = actividad.pasos.flatMap((p, i) => (p.tipo === 'lista' ? [{ titulo: p.titulo, items: resp[i].filter((x) => x.trim()) }] : []))
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease }}>
      <p className="text-sm text-zinc-500">Día {actividad.dia} completado</p>
      <h1 className="mt-1 text-4xl font-medium text-balance sm:text-5xl">Gracias. {r.escritas > 0 ? `Hoy escribiste ${r.escritas} ${r.escritas === 1 ? 'cosa' : 'cosas'} por las que agradecer.` : 'Un día más de práctica.'}</h1>
      <motion.p initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3, ease, delay: 0.1 }} className="mt-6 inline-flex items-center gap-3 rounded-full bg-[#F6E7C2] px-5 py-3 text-[16px]">
        <Flame className="size-5 text-brand-deep" aria-hidden /><span><span className="tnum font-semibold">{seguidos}</span> {seguidos === 1 ? 'día seguido' : 'días seguidos'} · {mensajeRacha(seguidos)}</span>
      </motion.p>
      <dl className="tarjeta mt-6 max-w-xl divide-y divide-zinc-200 px-6 py-2 text-[16px]">
        {r.escritas > 0 && <div className="flex justify-between py-3"><dt className="text-zinc-600">Bendiciones escritas</dt><dd className="tnum font-medium">{r.escritas}</dd></div>}
        {r.agradecidas > 0 && <div className="flex justify-between py-3"><dt className="text-zinc-600">Momentos agradecidos por adelantado</dt><dd className="tnum font-medium">{r.agradecidas}</dd></div>}
        {actividad.pasos.some((p) => p.tipo === 'nocturna') && <div className="flex justify-between py-3"><dt className="text-zinc-600">Piedra mágica</dt><dd className="font-medium">{r.noche ? 'Hecha' : 'Esta noche'}</dd></div>}
        <div className="flex justify-between py-3"><dt className="text-zinc-600">Día del reto</dt><dd className="tnum font-medium">{actividad.dia} de {reto.duracion_dias}</dd></div>
      </dl>
      {lista.map((l) => l.items.length > 0 && (
        <section key={l.titulo} className="mt-10 max-w-xl">
          <h2 className="text-xl font-medium">{l.titulo}</h2>
          <ol className="tarjeta mt-3 divide-y divide-zinc-200 px-6 py-2">
            {l.items.map((x, i) => <li key={i} className="flex gap-4 py-2.5 text-[16px]"><span className="tnum w-6 shrink-0 text-right text-zinc-400">{i + 1}</span><span className="min-w-0 break-words">{x}</span></li>)}
          </ol>
        </section>
      ))}
      <p className="mt-10 max-w-xl text-[16px] text-zinc-600">{hayMas ? (actividad.dia >= hoy ? `Mañana se abre el día ${actividad.dia + 1}.` : `Sigue con el día ${actividad.dia + 1}.`) : 'Llegaste al final del reto. Felicitaciones.'}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Enlace href={`/retos/${reto.slug}`} className="btn-primario">Ver el reto</Enlace>
        <Enlace href="/" className="btn-suave">Inicio</Enlace>
        <button onClick={onEditar} className="btn-press inline-flex h-14 items-center rounded-2xl px-5 text-zinc-600 underline decoration-zinc-300 underline-offset-4">Revisar mis respuestas</button>
      </div>
    </motion.div>
  )
}

/** La actividad de un día: la consigna, el material y los pasos. Se guarda sola mientras escribes. */
export default function Actividad({ slug, dia: pedido, session }) {
  const [d, setD] = useState(undefined)
  const [error, setError] = useState('')
  const [resp, setResp] = useState(null)
  const [terminada, setTerminada] = useState(false)
  const [viendoResumen, setViendoResumen] = useState(false)
  const [guardado, setGuardado] = useState('') // '', 'guardando', 'guardado', 'error'
  const [enviando, setEnviando] = useState(false)
  const entregaId = useRef(null)
  const sucio = useRef(false)
  const cola = useRef(Promise.resolve())

  useEffect(() => {
    let vivo = true
    setD(undefined); setError(''); setResp(null); sucio.current = false
    cargarActividad(slug, pedido, session.id).then((x) => {
      if (!vivo) return
      setD(x)
      if (x?.actividad) {
        entregaId.current = x.entrega?.id ?? null
        setResp(respuestasIniciales(x.actividad.pasos, x.entrega?.respuestas))
        const hecha = !!x.entrega?.completada_en
        setTerminada(hecha); setViendoResumen(hecha)
      }
    }).catch((e) => vivo && setError(e.message))
    return () => { vivo = false }
  }, [slug, pedido, session.id])

  const guardar = useCallback((respuestas, completar = false) => {
    // Las escrituras se encadenan: así la primera crea la fila y las siguientes solo la actualizan.
    cola.current = cola.current.then(async () => {
      setGuardado('guardando')
      try {
        entregaId.current = await guardarEntrega({ entregaId: entregaId.current, inscripcionId: d.ins.id, actividadId: d.actividad.id, respuestas, completar })
        setGuardado('guardado')
      } catch (e) { setGuardado('error'); throw e }
    })
    return cola.current
  }, [d])

  // Autoguardado: 700 ms después de dejar de escribir.
  useEffect(() => {
    if (!resp || !sucio.current) return
    const t = setTimeout(() => { guardar(resp).catch(() => {}) }, 700)
    return () => clearTimeout(t)
  }, [resp, guardar])

  const cambiar = (i) => (v) => { sucio.current = true; setResp((r) => ({ ...r, [i]: v })) }

  async function terminar() {
    setEnviando(true)
    try { await guardar(resp, true); setTerminada(true); setViendoResumen(true); window.scrollTo(0, 0) }
    catch (e) { toast.error(`No se pudo guardar: ${e.message}`) }
    finally { setEnviando(false) }
  }

  if (error) return <p role="alert" className="text-sm text-brand-deep">No se pudo cargar: {error}</p>
  if (d === undefined || (d?.actividad && !resp)) return <p className="text-sm text-zinc-500">Cargando…</p>
  if (d === null) return <p className="text-sm text-zinc-600">Ese reto no existe.</p>
  if (!d.ins) return <p className="text-sm text-zinc-600">Primero únete al reto. <Enlace href={`/retos/${slug}`} className="font-medium text-brand-deep underline underline-offset-4">Ver el reto</Enlace></p>
  if (!d.actividad) {
    const antes = d.diaPedido < 1 || d.diaPedido <= d.dia
    return (
      <div>
        <Enlace href={`/retos/${slug}`} className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" aria-hidden />{d.reto.titulo}</Enlace>
        <p className="mt-6 max-w-prose text-[17px] text-zinc-700">{d.dia === 0 ? 'Tu reto empieza mañana.' : antes ? 'Este día no tiene actividad.' : 'Este día todavía no se abre.'}</p>
      </div>
    )
  }

  const { actividad, reto } = d
  if (terminada && viendoResumen) return <Resumen d={d} resp={resp} onEditar={() => setViendoResumen(false)} />

  const falta = faltantes(actividad.pasos, resp)
  const completo = falta.length === 0
  return (
    <div>
      <Enlace href={`/retos/${slug}`} className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" aria-hidden />{reto.titulo}</Enlace>
      <p className="mt-4 text-sm text-zinc-500">Día {actividad.dia} de {reto.duracion_dias}{actividad.dia === d.dia ? ' · hoy' : ''}</p>
      <h1 className="mt-1 text-4xl font-medium text-balance sm:text-5xl">{actividad.titulo}</h1>
      <p className="mt-5 max-w-prose text-[17px] leading-relaxed text-zinc-700 text-pretty">{actividad.consigna}</p>
      <Medios medios={actividad.medios} />

      <div className="mt-6 space-y-4">
        {actividad.pasos.map((p, i) => <Paso key={i} n={i + 1} paso={p} valor={resp[i]} set={cambiar(i)} />)}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button onClick={terminar} disabled={!completo || enviando} className="btn-primario px-8">
          {enviando && <Loader2 className="size-4 animate-spin" aria-hidden />}{terminada ? 'Guardar cambios' : 'Terminar mi día'}{!enviando && <ArrowRight className="size-4" aria-hidden />}
        </button>
        <p className="text-sm text-zinc-500" aria-live="polite">
          {guardado === 'guardando' && 'Guardando…'}
          {guardado === 'guardado' && <span className="inline-flex items-center gap-1"><Check className="size-4 text-teal" aria-hidden />Guardado</span>}
          {guardado === 'error' && <span className="text-brand-deep">No se pudo guardar. Revisa tu conexión.</span>}
          {!guardado && !completo && `Falta${falta.length > 1 ? 'n' : ''} ${falta.length} ${falta.length > 1 ? 'pasos' : 'paso'} para terminar`}
        </p>
      </div>
      {!completo && falta.length > 0 && <p className="mt-2 text-sm text-zinc-500">Pendiente: {falta.map((i) => `paso ${i + 1}`).join(', ')}.</p>}
    </div>
  )
}
