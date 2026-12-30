import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, Headphones, Loader2, Moon, X } from 'lucide-react'
import Galeria from './Galeria'
import { armarDiapositivas, clasificarMedios, pantallaInicial, puedeAvanzar } from './diapositivas'
import { useDibujo } from './dibujo'
import { esOpcional, faltantes } from './reglas'
import { CREMA, TINTA, partirTitulo, temaDe } from './tema'

const ease = [0.23, 1, 0.32, 1]
const reducido = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
const velo = (fg, pct) => `color-mix(in srgb, ${fg} ${pct}%, transparent)`
const campo = 'w-full rounded-2xl bg-[#F1EBDD] px-4 py-3 text-[17px] text-[#1A1A1A] outline-none ring-2 ring-transparent transition-shadow placeholder:text-zinc-500 focus:bg-white focus:ring-[#1A1A1A]'

/** Tarjeta crema con borde de tinta: donde la persona escribe y marca. */
export function Panel({ children, className = '' }) {
  return <div className={`rounded-[32px] border-[3px] p-5 sm:p-6 ${className}`} style={{ background: CREMA, borderColor: TINTA, color: TINTA }}>{children}</div>
}

export function Pildora({ children, className = '' }) {
  return <span className={`inline-block self-start rounded-full px-4 py-2 font-mono text-[13px] uppercase tracking-wide ${className}`} style={{ background: TINTA, color: CREMA }}>{children}</span>
}

/** Título grande con la última palabra marcada, como en las láminas. */
export const Titulo = ({ texto, tema, tam = 'text-[46px] sm:text-[64px]', refTitulo }) => {
  const { resto, ultima } = partirTitulo(texto)
  return (
    <h1 ref={refTitulo} tabIndex={-1} className={`font-semibold leading-[0.96] tracking-[-0.035em] text-balance outline-none ${tam}`} style={{ color: tema.fg }}>
      {resto && `${resto} `}
      <mark className="px-[.06em]" style={{ background: `linear-gradient(transparent 52%, ${tema.hl} 52%, ${tema.hl} 90%, transparent 90%)`, color: tema.hlTinta }}>{ultima}</mark>
    </h1>
  )
}

/** El dibujo del día sobre su círculo de color. */
export function Mascota({ tema, className = '', style }) {
  const src = useDibujo(tema.dibujo, tema.ropa)
  return (
    <div className={`relative aspect-square ${className}`} style={style} aria-hidden>
      <div className="absolute inset-[6%] rounded-full" style={{ background: tema.blob }} />
      {src && <img src={src} alt="" className="absolute inset-0 size-full object-contain" draggable="false" />}
    </div>
  )
}

function CasillaGrande({ marcado, onChange, children, tema }) {
  return (
    <label className="foco flex cursor-pointer items-center gap-4 rounded-[24px] border-[3px] px-5 py-4 text-[19px] font-medium transition-colors duration-150" style={{ borderColor: TINTA, background: marcado ? TINTA : CREMA, color: marcado ? CREMA : TINTA }}>
      <input type="checkbox" checked={marcado} onChange={(e) => onChange(e.target.checked)} className="sr-only" />
      <span className="grid size-9 shrink-0 place-items-center rounded-full border-[3px]" style={{ borderColor: marcado ? CREMA : TINTA, background: marcado ? tema.hl : 'transparent' }} aria-hidden>{marcado && <Check className="size-5" style={{ color: TINTA }} strokeWidth={3} />}</span>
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
    if (inputs?.[i + 1]) inputs[i + 1].focus(); else e.currentTarget.blur()
  }
  const hechos = valor.filter((v) => v.trim()).length
  return (
    <>
      <ol ref={lista} className="space-y-2.5">
        {valor.map((v, i) => (
          <li key={i} className="flex items-center gap-3">
            <span className="tnum w-7 shrink-0 text-right font-mono text-sm text-zinc-600" aria-hidden>{i + 1}</span>
            <input className={campo} aria-label={`${etiqueta}, ${i + 1} de ${valor.length}`} placeholder={ejemplos?.[i] ?? ''} value={v} enterKeyHint={i === valor.length - 1 ? 'done' : 'next'}
              onChange={(e) => onChange(valor.map((x, k) => (k === i ? e.target.value : x)))} onKeyDown={(e) => siguiente(e, i)} />
          </li>
        ))}
      </ol>
      <p className="tnum mt-4 font-mono text-sm text-zinc-700" aria-live="polite">{hechos} de {valor.length}</p>
    </>
  )
}

/** Lo que se hace en un paso (cada tipo con su control), grande y táctil. */
function Controles({ paso, valor, set, tema }) {
  const etiqueta = paso.titulo || 'Tu respuesta'
  switch (paso.tipo) {
    case 'lista': return <Panel><Renglones valor={valor} onChange={set} etiqueta={etiqueta} /></Panel>
    case 'agradecer': return <Panel><Renglones valor={valor} onChange={set} ejemplos={paso.ejemplos} etiqueta={etiqueta} /></Panel>
    case 'reflexion': return <Panel><textarea className={`${campo} min-h-48 resize-y`} aria-label={etiqueta} placeholder="Escribe aquí…" value={valor} onChange={(e) => set(e.target.value)} /></Panel>
    case 'grupo': return (
      <Panel>
        <p className="text-[19px] leading-relaxed text-pretty">{paso.pregunta}</p>
        <textarea className={`${campo} mt-4 min-h-36 resize-y`} aria-label={paso.pregunta} placeholder="Compartir con el grupo (opcional)" value={valor} onChange={(e) => set(e.target.value)} />
      </Panel>
    )
    case 'encuesta': return (
      <div role="radiogroup" aria-label={etiqueta} className="flex flex-col gap-3">
        {paso.opciones.map((o) => {
          const sel = valor === o
          return (
            <button key={o} type="button" role="radio" aria-checked={sel} onClick={() => set(o)}
              className="foco btn-press flex min-h-[3.75rem] items-center justify-between gap-3 rounded-[24px] border-[3px] px-5 py-3 text-left text-[19px] font-medium transition-colors duration-150" style={{ borderColor: TINTA, background: sel ? TINTA : CREMA, color: sel ? CREMA : TINTA }}>
              <span className="text-pretty">{o}</span>
              <span className="grid size-8 shrink-0 place-items-center rounded-full border-[3px]" style={{ borderColor: sel ? CREMA : TINTA, background: sel ? tema.hl : 'transparent' }} aria-hidden>{sel && <Check className="size-4" style={{ color: TINTA }} strokeWidth={3} />}</span>
            </button>
          )
        })}
      </div>
    )
    case 'lectura': return (
      <div className="flex flex-col gap-4">
        {paso.texto && <Panel><p className="whitespace-pre-line text-[19px] leading-relaxed text-pretty">{paso.texto}</p></Panel>}
        <CasillaGrande marcado={valor} onChange={set} tema={tema}>Ya lo leí</CasillaGrande>
      </div>
    )
    case 'frase': return (
      <div className="flex flex-col gap-6">
        <p className="text-[32px] font-medium leading-[1.12] tracking-[-0.02em] text-balance sm:text-[40px]" style={{ color: tema.fg, fontFamily: 'var(--font-display)' }}>«{paso.frase}»</p>
        <CasillaGrande marcado={valor} onChange={set} tema={tema}>La dije</CasillaGrande>
      </div>
    )
    case 'nocturna': return (
      <div className="flex flex-col gap-4">
        <Panel className="flex items-start gap-3 !bg-[#E4E7EF]"><Moon className="mt-1 size-6 shrink-0 text-[#5F6B8A]" aria-hidden /><p className="text-[18px] leading-relaxed text-pretty">Esto es para la noche. Puedes terminar tu día ahora y volver a marcarlo antes de dormir.</p></Panel>
        <CasillaGrande marcado={valor} onChange={set} tema={tema}>Ya lo hice esta noche</CasillaGrande>
      </div>
    )
    default: return <CasillaGrande marcado={valor} onChange={set} tema={tema}>Ya lo hice</CasillaGrande>
  }
}

const TITULO_POR_DEFECTO = { frase: 'Dilo en voz alta', lectura: 'Lee con calma', nocturna: 'Antes de dormir', hacer: 'Hazlo ahora', grupo: 'Compártelo' }

function VistaPaso({ paso, i, total, valor, set, tema, refTitulo }) {
  const decorativo = ['hacer', 'lectura', 'frase', 'nocturna'].includes(paso.tipo)
  return (
    <div className="flex flex-col gap-5">
      <Pildora>Paso {i + 1} de {total}{esOpcional(paso) ? ' · opcional' : ''}</Pildora>
      <Titulo texto={paso.titulo || TITULO_POR_DEFECTO[paso.tipo] || 'Tu respuesta'} tema={tema} tam="text-[36px] sm:text-[52px]" refTitulo={refTitulo} />
      <Controles paso={paso} valor={valor} set={set} tema={tema} />
      {decorativo && <Mascota tema={tema} className="mx-auto mt-2 w-44 sm:w-52" />}
    </div>
  )
}

function VistaPortada({ actividad, reto, tema, refTitulo }) {
  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {tema.momento ? <Pildora>{tema.momento}</Pildora> : <span />}
        <span className="tnum font-mono text-base font-medium" style={{ color: tema.fg }}>Día {String(actividad.dia).padStart(2, '0')} / {reto.duracion_dias}</span>
      </div>
      <Titulo texto={actividad.titulo} tema={tema} tam="text-[48px] sm:text-[72px]" refTitulo={refTitulo} />
      {/* El dibujo ocupa el espacio que queda, siempre cuadrado: min(ancho, alto) del recuadro. */}
      <div className="grid min-h-[230px] flex-1 place-items-center overflow-hidden rounded-[40px] border-[3px] p-3" style={{ background: CREMA, borderColor: TINTA, containerType: 'size' }}>
        <Mascota tema={tema} style={{ width: 'min(100cqw, 100cqh)', height: 'min(100cqw, 100cqh)' }} />
      </div>
    </div>
  )
}

function VistaInicio({ actividad, tema, refTitulo }) {
  return (
    <div className="flex flex-col gap-5">
      <Pildora>Para empezar</Pildora>
      <Titulo texto="Antes de comenzar" tema={tema} tam="text-[36px] sm:text-[52px]" refTitulo={refTitulo} />
      <Panel><p className="whitespace-pre-line text-[20px] leading-relaxed text-pretty">{actividad.consigna}</p></Panel>
    </div>
  )
}

function VistaMaterial({ actividad, tema, refTitulo }) {
  const { imagenes, audios, otros } = clasificarMedios(actividad.medios)
  return (
    <div className="flex flex-col gap-5">
      <Pildora>Material de hoy</Pildora>
      <Titulo texto={imagenes.length ? 'Tus láminas del día' : 'Tu material del día'} tema={tema} tam="text-[36px] sm:text-[52px]" refTitulo={refTitulo} />
      {imagenes.length > 0 && <div style={{ color: tema.fg }}><Galeria imagenes={imagenes} /></div>}
      {audios.length > 0 && (
        <section className="space-y-3" aria-label="Audios">
          {audios.map((m) => (
            <Panel key={m.url} className="!p-4">
              <p className="flex items-center gap-2 text-[16px] font-medium"><Headphones className="size-5 shrink-0" aria-hidden />{m.titulo}{m.segundos > 0 && <span className="tnum font-normal text-zinc-600">· {mmss(m.segundos)}</span>}</p>
              <audio controls preload="none" src={m.url} className="mt-3 w-full" />
            </Panel>
          ))}
        </section>
      )}
      {otros.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Más material">
          {otros.map((m, i) => {
            const cl = 'foco inline-flex min-h-11 items-center rounded-full border-[3px] px-5 text-[16px] font-medium'
            const st = { background: CREMA, borderColor: TINTA, color: TINTA }
            return <li key={i}>{m.url && /^https:/.test(m.url) ? <a href={m.url} target="_blank" rel="noopener noreferrer" className={cl} style={st}>{m.titulo}</a> : <span className={cl} style={st}>{m.titulo} · próximamente</span>}</li>
          })}
        </ul>
      )}
    </div>
  )
}

/**
 * La actividad del día como una presentación a pantalla completa: un paso por pantalla, con el color y el dibujo del día.
 * No guarda nada por sí sola: recibe las respuestas y avisa cada cambio (el contenedor las guarda).
 */
export default function Jugador({ actividad, reto, resp, onCambio, guardado, onTerminar, terminada, onSalir, enviando, previa = false }) {
  const tema = useMemo(() => temaDe(actividad), [actividad])
  const diapositivas = useMemo(() => armarDiapositivas(actividad), [actividad])
  const [pos, setPos] = useState(() => pantallaInicial(diapositivas, actividad.pasos, resp, terminada))
  const [dir, setDir] = useState(1)
  const refTitulo = useRef(null)
  const scroll = useRef(null)

  const d = diapositivas[pos]
  const ultima = pos === diapositivas.length - 1
  const puede = previa || puedeAvanzar(d, actividad.pasos, resp)
  const totalPasos = actividad.pasos.length

  const ir = useCallback((k) => { setDir(k > pos ? 1 : -1); setPos(Math.max(0, Math.min(diapositivas.length - 1, k))) }, [pos, diapositivas.length])
  const siguiente = useCallback(() => {
    if (!puede || enviando) return
    if (!ultima) return ir(pos + 1)
    const falta = previa ? [] : faltantes(actividad.pasos, resp)
    if (falta.length) return ir(diapositivas.findIndex((x) => x.k === 'paso' && x.i === falta[0]))
    onTerminar()
  }, [puede, enviando, ultima, ir, pos, actividad.pasos, resp, diapositivas, onTerminar])

  // Cada pantalla nueva empieza arriba y se anuncia: el foco va al título.
  useEffect(() => {
    scroll.current?.scrollTo(0, 0)
    const t = setTimeout(() => refTitulo.current?.focus({ preventScroll: true }), 60)
    return () => clearTimeout(t)
  }, [pos])
  // Con la presentación abierta la página de atrás no se desplaza.
  useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o } }, [])
  // Flechas del teclado (menos mientras se escribe).
  useEffect(() => {
    const f = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return
      if (e.key === 'ArrowRight') { e.preventDefault(); siguiente() } else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(pos - 1) }
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [siguiente, ir, pos])

  const anuncio = d.k === 'paso' ? `Paso ${d.i + 1} de ${totalPasos}: ${actividad.pasos[d.i].titulo || ''}` : d.k === 'portada' ? `Día ${actividad.dia}: ${actividad.titulo}` : d.k === 'inicio' ? 'Para empezar' : 'Material de hoy'
  const etiqueta = ultima ? (previa ? 'Cerrar la vista previa' : terminada ? 'Guardar cambios' : 'Terminar mi día') : pos === 0 ? 'Empezar' : 'Siguiente'
  const dur = reducido() ? 0 : 0.22
  const col = 'mx-auto w-full max-w-xl sm:max-w-2xl px-5'

  let vista
  if (d.k === 'portada') vista = <VistaPortada actividad={actividad} reto={reto} tema={tema} refTitulo={refTitulo} />
  else if (d.k === 'inicio') vista = <VistaInicio actividad={actividad} tema={tema} refTitulo={refTitulo} />
  else if (d.k === 'material') vista = <VistaMaterial actividad={actividad} tema={tema} refTitulo={refTitulo} />
  else vista = <VistaPaso paso={actividad.pasos[d.i]} i={d.i} total={totalPasos} valor={resp[d.i]} set={onCambio(d.i)} tema={tema} refTitulo={refTitulo} />

  return (
    <div className="fixed inset-0 z-30 flex flex-col" style={{ background: tema.bg, color: tema.fg }} role="region" aria-label={`Actividad del día ${actividad.dia}`}>
      <header className={`${col} flex items-center gap-3 pb-2 pt-[max(1rem,env(safe-area-inset-top))]`}>
        <button type="button" onClick={onSalir} aria-label="Salir de la actividad" className="foco btn-press grid size-11 shrink-0 place-items-center rounded-full border-[3px]" style={{ background: CREMA, borderColor: TINTA, color: TINTA }}><X className="size-5" aria-hidden /></button>
        <ol className="flex flex-1 items-center gap-1.5" aria-label="Avance">
          {diapositivas.map((_, k) => (
            <li key={k} className="flex-1">
              <button type="button" onClick={() => k < pos && ir(k)} disabled={k >= pos} aria-label={`Ir a la pantalla ${k + 1} de ${diapositivas.length}`} aria-current={k === pos ? 'step' : undefined} className="flex h-8 w-full items-center disabled:cursor-default">
                <span className="block h-1.5 w-full rounded-full transition-colors duration-200" style={{ background: k <= pos ? tema.fg : velo(tema.fg, 32) }} />
              </button>
            </li>
          ))}
        </ol>
        <span className="w-[5.5rem] shrink-0 text-right font-mono text-xs" aria-live="polite">
          {previa && <span className="rounded-full px-2 py-1" style={{ background: TINTA, color: CREMA }}>Vista previa</span>}{guardado === 'guardando' && 'Guardando…'}{guardado === 'guardado' && <span className="inline-flex items-center gap-1"><Check className="size-3.5" aria-hidden />Guardado</span>}{guardado === 'error' && 'Sin conexión'}
        </span>
      </header>

      <main ref={scroll} className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        <div className={`${col} flex flex-1 flex-col pb-6 pt-3`}>
          <AnimatePresence mode="wait" initial={false} custom={dir}>
            <motion.div key={pos} className="flex flex-1 flex-col" initial={{ opacity: 0, x: dir * 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -28, transition: { duration: dur / 2.2, ease } }} transition={{ duration: dur, ease }}>
              {vista}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
      <p className="sr-only" role="status" aria-live="polite">{anuncio}</p>

      <footer className={`${col} pb-[max(1rem,env(safe-area-inset-bottom))] pt-3`}>
        {!puede && <p className="mb-3 text-center" role="status"><Pildora className="!self-auto">Completa este paso para seguir</Pildora></p>}
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => ir(pos - 1)} disabled={pos === 0} aria-label="Pantalla anterior" className="foco btn-press grid size-14 shrink-0 place-items-center rounded-2xl border-[3px] disabled:opacity-35" style={{ background: velo(CREMA, 15), borderColor: tema.fg, color: tema.fg }}><ArrowLeft className="size-5" aria-hidden /></button>
          <button type="button" onClick={siguiente} disabled={!puede || enviando} className="foco btn-press flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl border-[3px] text-[18px] font-semibold transition-opacity disabled:opacity-45" style={{ background: CREMA, borderColor: TINTA, color: TINTA }}>
            {enviando ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}{etiqueta}{!enviando && <ArrowRight className="size-5" aria-hidden />}
          </button>
        </div>
      </footer>
    </div>
  )
}
