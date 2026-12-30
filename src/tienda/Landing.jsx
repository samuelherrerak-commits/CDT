import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, BarChart3, BellRing, CalendarDays, Check, Plus, Smartphone } from 'lucide-react'
import { configurado } from '../lib/supabase'
import { Enlace } from '../lib/router'
import { readLocal, writeLocal } from '../lib/api'
import { listarProductos } from './datos'
import TarjetaProducto from './TarjetaProducto'
import Manchas from '../components/Manchas'

const ease = [0.23, 1, 0.32, 1]
const SITIO_MTH = 'https://medicionytalentohumano.net/'
// Cuando MTH entregue la foto de Johanna, se pone aquí (por ejemplo '/johanna.jpg') y reemplaza la vista del día dentro del arco.
const FOTO_HERO = ''
// Presentación corta de quien acompaña los retos, escrita por MTH. Mientras esté vacía, la sección no se muestra.
const PRESENTACION = ''
const FOTO_GUIA = ''

const PASOS = [
  { titulo: 'Elige tu reto', texto: 'Lee el temario y lo que incluye antes de decidir.' },
  { titulo: 'Haz la actividad del día', texto: 'Desde tu teléfono, cuando te quede bien.' },
  { titulo: 'Mira tu avance', texto: 'Resumen, racha y progreso al terminar cada día.' },
]
const BENEFICIOS = [
  { Icono: CalendarDays, titulo: 'Un día a la vez', texto: 'Lo siguiente se abre cuando te toca, para que no te abrume.' },
  { Icono: BarChart3, titulo: 'Tu avance a la vista', texto: 'Días hechos, racha y etapa en la que vas.' },
  { Icono: Smartphone, titulo: 'En tu teléfono', texto: 'Se abre en el navegador y se puede instalar como app.' },
  { Icono: BellRing, titulo: 'Recordatorios', texto: 'Avisos para no perder el día (si los activas).' },
]
const PREGUNTAS = [
  ['¿Necesito instalar algo?', 'No. Se abre en el navegador, y si quieres puedes añadirla a la pantalla de inicio del teléfono para entrar con un toque.'],
  ['¿Cuándo se abre cada día?', 'Cada actividad se abre a las 00:00 (hora de Caracas) del día que te toca. Empiezas tu propio día 1 el día que te inscribes.'],
  ['¿Cómo pago?', 'Haces el pago con los datos que verás en la página del reto, escribes la referencia y nosotros lo revisamos. Al aprobarlo, entras al reto.'],
  ['¿Puedo hacerlo desde el teléfono?', 'Sí. Está pensado para teléfono y computadora por igual.'],
]

/** Marco en arco con borde punteado. Con foto la muestra; sin foto, muestra lo que se vería dentro del portal. */
function Arco({ foto, children, className = '' }) {
  return (
    <div className={`arco bg-transparent ${className}`}>
      <div className="foto">{foto ? <img src={foto} alt="" className="h-full w-full object-cover" /> : children}</div>
    </div>
  )
}

/** Cómo se ve el día dentro del portal (ilustrativo, no son datos de nadie). */
function VistaDia() {
  return (
    <div className="flex h-full flex-col justify-center px-6 pb-14 pt-14 sm:px-9" aria-hidden>
      <p className="text-[26px] font-medium leading-tight sm:text-3xl" style={{ fontFamily: 'var(--font-display)' }}>Agradecer lo que llamamos negatividad</p>
      <ul className="mt-5 space-y-2.5">
        {['Tus 10 bendiciones', 'Una reflexión del día', 'Piedra mágica de la noche'].map((t, i) => (
          <li key={t} className="flex items-center gap-3 rounded-2xl bg-white/90 px-3.5 py-2.5 text-[14px]">
            <span className={`grid size-5 shrink-0 place-items-center rounded-full ${i < 2 ? 'bg-brand text-white' : 'border border-zinc-300'}`}>{i < 2 && <Check className="size-3" />}</span>{t}
          </li>
        ))}
      </ul>
      <span className="mt-5 block h-1.5 overflow-hidden rounded-full bg-white/80"><span className="block h-full w-[21%] rounded-full bg-brand" /></span>
    </div>
  )
}

function Flota({ Icono, dato, texto, className, tono = 'brand' }) {
  return (
    <div className={`absolute hidden items-center gap-2.5 sm:flex rounded-2xl bg-white px-3.5 py-2.5 shadow-[0_10px_30px_rgba(26,26,26,.12)] ${className}`}>
      <i className={`grid size-9 place-items-center rounded-full not-italic ${tono === 'teal' ? 'bg-[#DCEBEC] text-teal' : 'bg-brand-tint text-brand-deep'}`}><Icono className="size-[17px]" aria-hidden /></i>
      <span className="text-[12.5px] leading-tight text-zinc-600"><b className="block text-[17px] font-medium text-zinc-900" style={{ fontFamily: 'var(--font-display)' }}>{dato}</b>{texto}</span>
    </div>
  )
}

export default function Landing() {
  const [productos, setProductos] = useState(() => readLocal('mth:catalogo', null))
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = 'Centro MTH · Retos y ejercicios de Medición y Talento Humano'
    if (!configurado) return
    listarProductos().then((p) => { setProductos(p); writeLocal('mth:catalogo', p) }).catch((e) => setError(e.message))
  }, [])

  const ir = (id) => (e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }) }

  return (
    <div className="min-h-dvh overflow-x-clip">
      <Manchas />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-8 sm:pt-4">
        <Enlace href="/" aria-label="MTH · Centro MTH"><img src="/logo-mth.png" alt="MTH · Medición y Talento Humano" width="108" height="60" className="-ml-1.5 h-[56px] w-auto" /></Enlace>
        <nav className="hidden items-center gap-8 text-[14.5px] text-zinc-600 md:flex" aria-label="Secciones">
          <a href="#productos" onClick={ir('productos')} className="hover:text-zinc-900">Catálogo</a>
          <a href="#como" onClick={ir('como')} className="hover:text-zinc-900">Cómo funciona</a>
          <a href="#preguntas" onClick={ir('preguntas')} className="hover:text-zinc-900">Preguntas</a>
          <a href={SITIO_MTH} target="_blank" rel="noopener noreferrer" className="hover:text-zinc-900">Sobre MTH</a>
        </nav>
        <Enlace href="/entrar" className="btn-borde btn-chico">Entrar</Enlace>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-8 sm:px-8 sm:pb-24 sm:pt-12 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}>
            <h1 className="text-balance text-[clamp(2.6rem,8.6vw,4.9rem)] font-medium leading-[1.02] tracking-[-0.03em]">Aprende practicando, <em className="not-italic text-brand">un día a la vez.</em></h1>
            <p className="mt-5 max-w-[28em] text-[17px] leading-relaxed text-zinc-600 text-pretty">Retos y ejercicios de Medición y Talento Humano con una actividad guiada cada día. Entras, la haces y sigues con tu vida.</p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <a href="#productos" onClick={ir('productos')} className="btn-primario">Ver los retos <ArrowRight className="size-4" aria-hidden /></a>
              <a href="#como" onClick={ir('como')} className="btn-borde">Cómo funciona</a>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease, delay: 0.08 }} className="relative mx-auto aspect-square w-full max-w-[420px] justify-self-center">
            <Arco foto={FOTO_HERO} className="h-full w-full"><VistaDia /></Arco>
            <Flota Icono={CalendarDays} dato="28 días" texto="un reto completo" className="-left-6 top-[10%]" />
            <Flota Icono={Check} dato="10 bendiciones" texto="cada amanecer" tono="teal" className="-right-6 bottom-[9%]" />
          </motion.div>
        </section>

        <section id="como" aria-labelledby="como-t" className="scroll-mt-4 bg-gradient-to-r from-brand via-[#F08A3C] to-ochre text-white">
          <h2 id="como-t" className="sr-only">Cómo funciona</h2>
          <ol className="mx-auto grid max-w-6xl gap-6 px-5 py-9 sm:px-8 sm:py-11 md:grid-cols-3 md:gap-10">
            {PASOS.map((p, i) => (
              <li key={p.titulo} className="flex items-start gap-3.5">
                <b className="grid size-10 shrink-0 place-items-center rounded-full bg-white/25 text-lg font-medium" style={{ fontFamily: 'var(--font-display)' }}>{i + 1}</b>
                <div><h3 className="text-xl font-medium">{p.titulo}</h3><p className="mt-1 text-[14.5px] leading-snug text-white/90">{p.texto}</p></div>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-16 sm:px-8 sm:pt-24 md:grid-cols-2 md:gap-16" aria-labelledby="ben">
          <div aria-hidden className="mx-auto grid w-full max-w-[420px] grid-cols-2 gap-2.5 rounded-[36px] border-2 border-dashed border-brand p-3">
            {[['Hoy', 'bg-brand rounded-[24px_24px_24px_90px]'], ['Racha', 'bg-teal rounded-[24px_24px_90px_24px]'], ['Reto', 'bg-ochre text-zinc-900 rounded-[24px_90px_24px_24px]'], ['Tú', 'bg-dusk rounded-[90px_24px_24px_24px]']].map(([t, c]) => (
              <div key={t} className={`grid aspect-square place-items-center text-3xl text-white ${c}`} style={{ fontFamily: 'var(--font-display)' }}>{t}</div>
            ))}
          </div>
          <div>
            <h2 id="ben" className="text-balance text-[clamp(1.9rem,4.6vw,2.9rem)] font-medium leading-[1.05] tracking-[-0.025em]">Pensado para que lo termines</h2>
            <p className="mt-3 max-w-[34em] leading-relaxed text-zinc-600 text-pretty">Un reto largo se vence por cansancio. Aquí cada día es pequeño y claro.</p>
            <ul className="mt-7 space-y-5">
              {BENEFICIOS.map(({ Icono, titulo, texto }) => (
                <li key={titulo} className="flex gap-3.5">
                  <i className="grid size-[46px] shrink-0 place-items-center rounded-full bg-brand-tint not-italic text-brand-deep"><Icono className="size-5" aria-hidden /></i>
                  <div><h3 className="text-[19px] font-medium">{titulo}</h3><p className="mt-0.5 text-[14.5px] leading-snug text-zinc-600">{texto}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="productos" className="mx-auto max-w-6xl scroll-mt-4 px-5 pt-16 sm:px-8 sm:pt-24" aria-labelledby="catalogo">
          <h2 id="catalogo" className="text-[clamp(1.9rem,4.6vw,2.9rem)] font-medium leading-[1.05] tracking-[-0.025em]">Catálogo de retos y ejercicios</h2>
          <p className="mt-3 max-w-[34em] leading-relaxed text-zinc-600">Cada uno tiene su página con lo que incluye, cuánto dura y el precio.</p>
          {!configurado && <p role="alert" className="mt-8 text-sm text-brand-deep">Falta configurar el sitio (Supabase). Avisa al administrador.</p>}
          {error && !productos && <p role="alert" className="mt-8 text-sm text-brand-deep">No se pudo cargar el catálogo: {error}</p>}
          {!productos && configurado && !error && <p className="mt-8 text-sm text-zinc-500">Cargando…</p>}
          {productos?.length === 0 && <p className="mt-8 text-zinc-600">Estamos preparando los próximos retos y ejercicios. Vuelve pronto.</p>}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {productos?.map((p) => <TarjetaProducto key={p.id} producto={p} />)}
          </div>
        </section>

        {PRESENTACION && (
          <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-16 sm:px-8 sm:pt-24 md:grid-cols-[.8fr_1.2fr] md:gap-16" aria-labelledby="guia">
            <Arco foto={FOTO_GUIA} className="mx-auto aspect-[.9] w-full max-w-[340px]" />
            <div>
              <h2 id="guia" className="text-[clamp(1.9rem,4.6vw,2.9rem)] font-medium leading-[1.05] tracking-[-0.025em]">Conoce a quien te acompaña</h2>
              <p className="mt-3 max-w-[34em] leading-relaxed text-zinc-600 text-pretty">{PRESENTACION}</p>
              <a href={SITIO_MTH} target="_blank" rel="noopener noreferrer" className="btn-borde mt-6">Sobre MTH <ArrowRight className="size-4" aria-hidden /></a>
            </div>
          </section>
        )}

        <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-4 px-5 pt-16 sm:px-8 sm:pt-24" aria-labelledby="faq">
          <h2 id="faq" className="text-[clamp(1.9rem,4.6vw,2.9rem)] font-medium leading-[1.05] tracking-[-0.025em]">Preguntas frecuentes</h2>
          <div className="mt-6">
            {PREGUNTAS.map(([q, a], i) => (
              <details key={q} open={i === 0} className="tarjeta-sm group mt-2.5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-[17px] font-medium [&::-webkit-details-marker]:hidden" style={{ fontFamily: 'var(--font-display)' }}>
                  {q}<Plus className="size-5 shrink-0 text-brand-deep transition-transform duration-200 group-open:rotate-45" aria-hidden />
                </summary>
                <p className="max-w-[46em] px-5 pb-5 text-[15px] leading-relaxed text-zinc-600">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-16 max-w-6xl px-3.5 sm:mt-24 sm:px-8" aria-label="Empezar">
          <div className="rounded-[32px] bg-gradient-to-br from-brand-deep via-brand to-[#F08A3C] px-6 py-10 text-center text-white sm:px-10 sm:py-16">
            <h2 className="mx-auto max-w-[16em] text-balance text-[clamp(1.9rem,5.2vw,3.2rem)] font-medium leading-[1.05] tracking-[-0.025em]">¿Listo para tu primer día?</h2>
            <a href="#productos" onClick={ir('productos')} className="btn-primario mt-6 !bg-white !text-brand-deep hover:!bg-brand-tint">Elegir un reto <ArrowRight className="size-4" aria-hidden /></a>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-[13px] text-zinc-500 sm:px-8 sm:py-10">
        <p>© {new Date().getFullYear()} MTH · Medición y Talento Humano</p>
        <div className="flex gap-6">
          <a href={SITIO_MTH} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">medicionytalentohumano.net</a>
          <Enlace href="/entrar" className="underline-offset-4 hover:underline">Entrar</Enlace>
        </div>
      </footer>
    </div>
  )
}
