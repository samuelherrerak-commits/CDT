import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, CalendarCheck, Check, ListChecks, LineChart } from 'lucide-react'
import { configurado } from '../lib/supabase'
import { Enlace, navegar } from '../lib/router'
import { readLocal, writeLocal } from '../lib/api'
import { listarProductos } from './datos'
import TarjetaProducto from './TarjetaProducto'

const ease = [0.23, 1, 0.32, 1]
const SITIO_MTH = 'https://medicionytalentohumano.net/'

const PASOS = [
  { Icono: ListChecks, titulo: 'Elige tu reto', texto: 'Cada producto es un reto o un curso con un objetivo claro y un temario que puedes leer antes de empezar.' },
  { Icono: CalendarCheck, titulo: 'Una actividad cada día', texto: 'Entras desde el teléfono o la computadora y haces la actividad del día. Lo que sigue se abre cuando te toca.' },
  { Icono: LineChart, titulo: 'Mira tu avance', texto: 'Al terminar cada día ves tu resumen, tu racha y cuánto llevas del reto.' },
]

/** Maqueta de cómo se ve el día dentro del portal (ilustrativa, no son datos de nadie). */
function VistaPrevia() {
  return (
    <div className="rounded-[28px] bg-zinc-900 p-5 text-zinc-100 shadow-[0_30px_80px_-30px_rgba(26,26,26,0.6)] sm:p-6" aria-hidden>
      <div className="flex items-center justify-between text-xs uppercase tracking-wider text-zinc-300">
        <span>Así se ve tu día</span><span className="rounded-full bg-zinc-800 px-2.5 py-1 normal-case tracking-normal text-zinc-300">Ejemplo</span>
      </div>
      <p className="mt-6 text-sm text-zinc-300">Día 6 de 28</p>
      <p className="mt-1 text-2xl font-medium leading-tight" style={{ fontFamily: 'var(--font-display)' }}>Agradecer lo que llamamos negatividad</p>
      <ul className="mt-6 space-y-3">
        {['Tus 10 bendiciones al amanecer', 'Una reflexión del día', 'Piedra mágica antes de dormir'].map((t, i) => (
          <li key={t} className="flex items-center gap-3 rounded-2xl bg-zinc-800 px-4 py-3 text-[15px]">
            <span className={`grid size-6 shrink-0 place-items-center rounded-full ${i < 2 ? 'bg-brand text-white' : 'border border-zinc-600'}`}>{i < 2 && <Check className="size-3.5" />}</span>{t}
          </li>
        ))}
      </ul>
      <div className="mt-6 flex items-center gap-3">
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-700"><span className="block h-full w-[21%] rounded-full bg-brand" /></span>
        <span className="tnum text-sm text-zinc-300">6 de 28</span>
      </div>
    </div>
  )
}

export default function Landing() {
  const [productos, setProductos] = useState(() => readLocal('mth:catalogo', null))
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = 'Centro MTH · Retos y cursos de Medición y Talento Humano'
    if (!configurado) return
    listarProductos().then((p) => { setProductos(p); writeLocal('mth:catalogo', p) }).catch((e) => setError(e.message))
  }, [])

  const irAlCatalogo = (e) => { e.preventDefault(); document.getElementById('productos')?.scrollIntoView({ behavior: 'smooth' }) }

  return (
    <div className="min-h-dvh bg-zinc-100">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-8">
        <Enlace href="/" aria-label="MTH · Centro MTH"><img src="/logo-mth.png" alt="MTH · Medición y Talento Humano" width="108" height="60" className="-ml-1.5 h-[60px] w-auto" /></Enlace>
        <nav className="flex items-center gap-1 text-sm">
          <a href="#productos" onClick={irAlCatalogo} className="btn-press hidden rounded-full px-4 py-2 text-zinc-700 hover:bg-zinc-200 sm:block">Productos</a>
          <a href={SITIO_MTH} target="_blank" rel="noopener noreferrer" className="btn-press hidden rounded-full px-4 py-2 text-zinc-700 hover:bg-zinc-200 sm:block">Sobre MTH</a>
          <Enlace href="/entrar" className="btn-press rounded-full bg-zinc-900 px-5 py-2.5 font-medium text-zinc-100 hover:bg-zinc-800">Entrar</Enlace>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-12 sm:px-8 sm:pt-20 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-16">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}>
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-brand-deep">Medición y Talento Humano</p>
            <h1 className="mt-5 text-balance text-[clamp(3.25rem,9vw,6.5rem)] font-semibold leading-[0.92] tracking-tight">
              Entrena tu talento<span className="text-brand">.</span> Un día a la vez<span className="text-brand">.</span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-zinc-600 text-pretty">Retos y cursos con una actividad guiada cada día, para que lo que aprendes se convierta en hábito.</p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <a href="#productos" onClick={irAlCatalogo} className="btn-press inline-flex h-14 items-center gap-2 rounded-2xl bg-brand-deep px-7 font-medium text-white hover:bg-brand-deep/90">Ver productos <ArrowRight className="size-4" aria-hidden /></a>
              <Enlace href="/entrar" className="btn-press inline-flex h-14 items-center rounded-2xl px-6 font-medium text-zinc-800 ring-1 ring-zinc-300 hover:bg-zinc-200">Ya tengo cuenta</Enlace>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease, delay: 0.08 }}><VistaPrevia /></motion.div>
        </section>

        <section className="bg-zinc-900 text-zinc-100" aria-labelledby="como">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <h2 id="como" className="max-w-xl text-4xl font-medium leading-tight text-balance sm:text-5xl">Cómo funciona</h2>
            <ol className="mt-12 grid gap-px overflow-hidden rounded-3xl bg-zinc-700 md:grid-cols-3">
              {PASOS.map(({ Icono, titulo, texto }, i) => (
                <li key={titulo} className="bg-zinc-900 p-7 sm:p-8">
                  <div className="flex items-center justify-between"><Icono className="size-7 text-brand" aria-hidden /><span className="tnum text-sm text-zinc-400">0{i + 1}</span></div>
                  <h3 className="mt-8 text-2xl font-medium">{titulo}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-zinc-300 text-pretty">{texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="productos" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-20 sm:px-8 sm:py-24" aria-labelledby="catalogo">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="catalogo" className="text-4xl font-medium leading-tight sm:text-5xl">Productos</h2>
            <p className="max-w-sm text-[15px] leading-relaxed text-zinc-600">Cada uno tiene su propia página con el temario y lo que incluye.</p>
          </div>
          {!configurado && <p role="alert" className="mt-8 text-sm text-brand-deep">Falta configurar el sitio (Supabase). Avisa al administrador.</p>}
          {error && !productos && <p role="alert" className="mt-8 text-sm text-brand-deep">No se pudo cargar el catálogo: {error}</p>}
          {!productos && configurado && !error && <p className="mt-8 text-sm text-zinc-500">Cargando…</p>}
          {productos?.length === 0 && <p className="mt-8 text-zinc-600">Estamos preparando los próximos retos. Vuelve pronto.</p>}
          <div className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {productos?.map((p) => <TarjetaProducto key={p.id} producto={p} />)}
          </div>
        </section>

        <section className="px-5 pb-20 sm:px-8 sm:pb-24">
          <div className="mx-auto max-w-6xl rounded-[32px] bg-brand-deep px-7 py-14 text-white sm:px-14 sm:py-20">
            <h2 className="max-w-2xl text-4xl font-medium leading-tight text-balance sm:text-6xl">Empieza hoy tu primer día.</h2>
            <div className="mt-9 flex flex-wrap gap-3">
              <a href="#productos" onClick={irAlCatalogo} className="btn-press inline-flex h-14 items-center gap-2 rounded-2xl bg-zinc-100 px-7 font-medium text-zinc-900 hover:bg-white">Elegir un reto <ArrowRight className="size-4" aria-hidden /></a>
              <button onClick={() => navegar('/entrar')} className="btn-press inline-flex h-14 items-center rounded-2xl px-6 font-medium ring-1 ring-white/40 hover:bg-white/10">Entrar</button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-300">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-zinc-600 sm:px-8">
          <p>© {new Date().getFullYear()} MTH · Medición y Talento Humano</p>
          <div className="flex gap-6">
            <a href={SITIO_MTH} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">medicionytalentohumano.net</a>
            <Enlace href="/entrar" className="underline-offset-4 hover:underline">Entrar</Enlace>
          </div>
        </div>
      </footer>
    </div>
  )
}
