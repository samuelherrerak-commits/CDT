import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Flame, X } from 'lucide-react'
import { toast } from 'sonner'
import Shell from '../components/Shell'
import { cargarActividad, guardarEntrega } from './datos'
import Jugador, { Mascota, Panel, Pildora, Titulo } from './Jugador'
import { mensajeRacha, rachaDe, respuestasIniciales, resumen } from './reglas'
import { CREMA, TINTA, temaDe } from './tema'
import { Enlace, navegar } from '../lib/router'

const ease = [0.23, 1, 0.32, 1]
const boton = 'foco btn-press inline-flex h-14 items-center justify-center rounded-2xl border-[3px] px-7 text-[17px] font-semibold'

/** El cierre del día, con el mismo color y dibujo que la actividad. */
function Resumen({ d, resp, onEditar }) {
  const { actividad, reto, dia: hoy } = d
  const tema = temaDe(actividad)
  const r = resumen(actividad.pasos, resp)
  const hayMas = actividad.dia < reto.duracion_dias
  const dias = new Map(d.actividades.map((x) => [x.id, x.dia]))
  const seguidos = rachaDe(hoy, d.entregas.map((e) => ({ ...e, actividad: { dia: dias.get(e.actividad_id) } })), actividad.dia)
  const lista = actividad.pasos.flatMap((p, i) => (p.tipo === 'lista' ? [{ titulo: p.titulo, items: resp[i].filter((x) => x.trim()) }] : []))
  const salir = () => navegar(`/retos/${reto.slug}`)
  return (
    <div className="fixed inset-0 z-30 overflow-y-auto overscroll-contain" style={{ background: tema.bg, color: tema.fg }} role="region" aria-label={`Día ${actividad.dia} completado`}>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease }} className="mx-auto w-full max-w-xl px-5 pb-12 pt-[max(1rem,env(safe-area-inset-top))] sm:max-w-2xl">
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={salir} aria-label="Cerrar" className="foco btn-press grid size-11 place-items-center rounded-full border-[3px]" style={{ background: CREMA, borderColor: TINTA, color: TINTA }}><X className="size-5" aria-hidden /></button>
          <Pildora>Día {actividad.dia} completado</Pildora>
        </div>
        <div className="mt-6"><Titulo texto="Gracias." tema={tema} tam="text-[64px] sm:text-[88px]" /></div>
        <p className="mt-4 text-[22px] font-medium leading-snug text-balance">{r.escritas > 0 ? `Hoy escribiste ${r.escritas} ${r.escritas === 1 ? 'cosa' : 'cosas'} por las que agradecer.` : 'Un día más de práctica.'}</p>

        <Panel className="mt-6 !rounded-[40px] text-center">
          <Mascota tema={tema} className="mx-auto h-48 sm:h-56" />
          <motion.p initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3, ease, delay: 0.15 }} className="mt-3 inline-flex items-center gap-3 rounded-full bg-[#F6E7C2] px-5 py-3 text-left text-[17px] font-medium">
            <Flame className="size-5 shrink-0 text-[#C5360F]" aria-hidden /><span className="tnum">{mensajeRacha(seguidos)}</span>
          </motion.p>
        </Panel>

        <Panel className="mt-4 !py-2">
          <dl className="divide-y divide-[#1A1A1A]/15 text-[17px]">
            {r.escritas > 0 && <div className="flex justify-between gap-4 py-3.5"><dt>Bendiciones escritas</dt><dd className="tnum font-semibold">{r.escritas}</dd></div>}
            {r.agradecidas > 0 && <div className="flex justify-between gap-4 py-3.5"><dt>Momentos agradecidos por adelantado</dt><dd className="tnum font-semibold">{r.agradecidas}</dd></div>}
            {actividad.pasos.some((p) => p.tipo === 'nocturna') && <div className="flex justify-between gap-4 py-3.5"><dt>Piedra mágica</dt><dd className="font-semibold">{r.noche ? 'Hecha' : 'Esta noche'}</dd></div>}
            <div className="flex justify-between gap-4 py-3.5"><dt>Día del reto</dt><dd className="tnum font-semibold">{actividad.dia} de {reto.duracion_dias}</dd></div>
          </dl>
        </Panel>

        {lista.map((l) => l.items.length > 0 && (
          <Panel key={l.titulo} className="mt-4">
            <h2 className="text-xl font-semibold">{l.titulo}</h2>
            <ol className="mt-3 divide-y divide-[#1A1A1A]/15">
              {l.items.map((x, i) => <li key={i} className="flex gap-4 py-2.5 text-[17px]"><span className="tnum w-6 shrink-0 text-right font-mono text-zinc-600">{i + 1}</span><span className="min-w-0 break-words">{x}</span></li>)}
            </ol>
          </Panel>
        ))}

        <Panel className="mt-4">
          <p className="text-[18px] text-pretty">{hayMas ? (actividad.dia >= hoy ? `Mañana se abre el día ${actividad.dia + 1}.` : `Sigue con el día ${actividad.dia + 1}.`) : 'Llegaste al final del reto. Felicitaciones.'}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Enlace href={`/retos/${reto.slug}`} className={boton} style={{ background: TINTA, borderColor: TINTA, color: CREMA }}>Ver el reto</Enlace>
            <Enlace href="/" className={boton} style={{ background: CREMA, borderColor: TINTA, color: TINTA }}>Inicio</Enlace>
          </div>
          <button type="button" onClick={onEditar} className="foco btn-press mt-4 inline-flex min-h-11 items-center rounded-xl px-1 text-[16px] underline underline-offset-4">Revisar mis respuestas</button>
        </Panel>
      </motion.div>
    </div>
  )
}

/** La actividad de un día. Se guarda sola mientras escribes; la presentación a pantalla completa está en Jugador. */
export default function Actividad({ slug, dia: pedido, session, onLogout }) {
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
    try { await guardar(resp, true); setTerminada(true); setViendoResumen(true) }
    catch (e) { toast.error(`No se pudo guardar: ${e.message}`) }
    finally { setEnviando(false) }
  }

  // Los avisos (cargando, error, día cerrado) van dentro del marco normal; la actividad y su cierre ocupan toda la pantalla.
  const marco = (hijos) => <Shell session={session} onLogout={onLogout} ancho="max-w-3xl">{hijos}</Shell>
  if (error) return marco(<p role="alert" className="text-sm text-brand-deep">No se pudo cargar: {error}</p>)
  if (d === undefined || (d?.actividad && !resp)) return marco(<p className="text-sm text-zinc-500">Cargando…</p>)
  if (d === null) return marco(<p className="text-sm text-zinc-600">Ese reto no existe.</p>)
  if (!d.ins) return marco(<p className="text-sm text-zinc-600">Primero únete al reto. <Enlace href={`/retos/${slug}`} className="font-medium text-brand-deep underline underline-offset-4">Ver el reto</Enlace></p>)
  if (!d.actividad) {
    const antes = d.diaPedido < 1 || d.diaPedido <= d.dia
    return marco(
      <div>
        <Enlace href={`/retos/${slug}`} className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" aria-hidden />{d.reto.titulo}</Enlace>
        <p className="mt-6 max-w-prose text-[17px] text-zinc-700">{d.dia === 0 ? 'Tu reto empieza mañana.' : antes ? 'Este día no tiene actividad.' : 'Este día todavía no se abre.'}</p>
      </div>,
    )
  }

  if (terminada && viendoResumen) return <Resumen d={d} resp={resp} onEditar={() => setViendoResumen(false)} />
  return (
    <Jugador key={d.actividad.id} actividad={d.actividad} reto={d.reto} resp={resp} onCambio={cambiar} guardado={guardado}
      onTerminar={terminar} terminada={terminada} enviando={enviando} onSalir={() => navegar(`/retos/${slug}`)} />
  )
}
