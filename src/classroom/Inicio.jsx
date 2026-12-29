import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Megaphone, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { cargarInicio, unirme } from './datos'
import { Enlace, navegar } from '../lib/router'
import { readLocal, writeLocal } from '../lib/api'
import { NOMBRE } from '../marca'

const ease = [0.23, 1, 0.32, 1]

function hace(iso) {
  const d = new Date(iso)
  if (Number.isNaN(+d)) return ''
  const dias = Math.floor((Date.now() - d.getTime()) / 86400000)
  if (dias <= 0) return 'Hoy'
  if (dias === 1) return 'Ayer'
  if (dias < 7) return `Hace ${dias} días`
  return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' }).format(d)
}

function Barra({ valor, total }) {
  return (
    <span className="mt-3 flex items-center gap-3">
      <span className="h-1 w-40 overflow-hidden rounded-full bg-zinc-200">
        <motion.span className="block h-full rounded-full bg-brand" initial={{ width: 0 }} animate={{ width: `${Math.min(100, (valor / total) * 100)}%` }} transition={{ duration: 0.6, ease }} />
      </span>
      <span className="tnum text-sm text-zinc-500">{valor} de {total} días hechos</span>
    </span>
  )
}

/** Inicio: la actividad de hoy, mis retos, retos disponibles, otros ejercicios y avisos. */
export default function Inicio({ session }) {
  const llave = `mth:inicio:${session.id}`
  const [datos, setDatos] = useState(() => readLocal(llave, null))
  const [error, setError] = useState('')
  const [uniendo, setUniendo] = useState('')

  const cargar = useCallback(async () => {
    try { const d = await cargarInicio(session.id); setDatos(d); setError(''); writeLocal(llave, d) }
    catch (e) { setError(e.message) }
  }, [session.id, llave])
  useEffect(() => { cargar() }, [cargar])
  useEffect(() => {
    const f = () => document.visibilityState === 'visible' && cargar()
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [cargar])

  async function unir(slug) {
    setUniendo(slug)
    try { await unirme(slug); navegar(`/retos/${slug}/hoy`) }
    catch (e) { toast.error(e.message); setUniendo('') }
  }

  const pendiente = datos?.misRetos.find((r) => r.hoy && !r.hoyHecha)
  return (
    <div>
      <h1 className="text-4xl font-medium sm:text-5xl">Hola, {session.name.split(' ')[0]}</h1>
      <p className="mt-2 text-[17px] text-zinc-500">Tu lugar en {NOMBRE}.</p>
      {error && !datos && <p role="alert" className="mt-6 max-w-prose text-sm text-brand-deep">No se pudo cargar: {error}</p>}

      {pendiente && (
        <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease }} className="mt-8" aria-labelledby="hoy">
          <p id="hoy" className="text-sm text-zinc-500">Tu actividad de hoy · {pendiente.reto.titulo}</p>
          <h2 className="mt-1 text-3xl font-medium text-balance sm:text-4xl">Día {pendiente.dia}: {pendiente.hoy.titulo}</h2>
          <Enlace href={`/retos/${pendiente.reto.slug}/hoy`} className="btn-press mt-5 inline-flex h-14 items-center gap-2 rounded-2xl bg-brand-deep px-7 font-medium text-white hover:bg-brand-deep/90">
            Hacer la actividad de hoy <ArrowRight className="size-4" aria-hidden />
          </Enlace>
        </motion.section>
      )}
      {datos && !pendiente && datos.misRetos.some((r) => r.hoyHecha) && <p className="mt-8 text-[17px] text-zinc-600">Hoy ya cumpliste. Gracias.</p>}

      <div className="mt-12 grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-12">
          <section aria-labelledby="mis">
            <h2 id="mis" className="text-2xl font-medium">Mis retos</h2>
            {!datos && !error && <p className="mt-4 text-sm text-zinc-500">Cargando…</p>}
            {datos && datos.misRetos.length === 0 && <p className="mt-4 max-w-prose text-sm leading-relaxed text-zinc-500">Todavía no estás en ningún reto.{datos.disponibles.some((r) => r.abierto) ? ' Únete a uno aquí abajo.' : ''}</p>}
            <ul className="mt-3 divide-y divide-zinc-300 border-y border-zinc-300">
              {datos?.misRetos.map((r) => (
                <li key={r.id}>
                  <Enlace href={`/retos/${r.reto.slug}`} className="btn-press group flex items-start gap-5 py-6">
                    <span className="min-w-0 flex-1">
                      <span className="block text-2xl font-medium transition-colors group-hover:text-brand-deep" style={{ fontFamily: 'var(--font-display)' }}>{r.reto.titulo}</span>
                      <span className="mt-1 block text-[15px] text-zinc-600">{r.dia > 0 ? `Día ${r.dia} de ${r.reto.duracion_dias}` : 'Empieza mañana'}{r.hoyHecha ? ' · hoy hecho' : ''}</span>
                      <Barra valor={r.hechas} total={r.reto.duracion_dias} />
                    </span>
                    <ArrowRight className="mt-2 size-5 shrink-0 text-zinc-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-brand-deep" aria-hidden />
                  </Enlace>
                </li>
              ))}
            </ul>
          </section>

          {datos && datos.disponibles.length > 0 && (
            <section aria-labelledby="disp">
              <h2 id="disp" className="text-2xl font-medium">Retos disponibles</h2>
              <ul className="mt-3 divide-y divide-zinc-300 border-y border-zinc-300">
                {datos.disponibles.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-4 py-6">
                    <div className="min-w-0 flex-1">
                      <p className="text-2xl font-medium" style={{ fontFamily: 'var(--font-display)' }}>{r.titulo}</p>
                      {r.subtitulo && <p className="mt-1 text-[15px] text-zinc-600">{r.subtitulo}</p>}
                    </div>
                    {r.abierto
                      ? <button onClick={() => unir(r.slug)} disabled={!!uniendo} className="btn-press flex h-11 items-center gap-2 rounded-xl bg-brand-deep px-5 text-sm font-medium text-white disabled:opacity-60">{uniendo === r.slug && <Loader2 className="size-4 animate-spin" aria-hidden />}Unirme</button>
                      : <span className="text-sm text-zinc-500">Por invitación</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="otros">
            <h2 id="otros" className="text-2xl font-medium">Otros ejercicios</h2>
            <ul className="mt-3 divide-y divide-zinc-300 border-y border-zinc-300">
              <li>
                <Enlace href="/e/contabilidad" className="btn-press group flex items-start gap-5 py-6">
                  <span className="min-w-0 flex-1">
                    <span className="block text-2xl font-medium transition-colors group-hover:text-brand-deep" style={{ fontFamily: 'var(--font-display)' }}>La contabilidad de tu tiempo</span>
                    <span className="mt-1 block max-w-prose text-[15px] leading-relaxed text-zinc-600 text-pretty">Registra tus actividades cada media hora y recibe tu estado de resultados de la semana.</span>
                  </span>
                  <ArrowRight className="mt-2 size-5 shrink-0 text-zinc-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-brand-deep" aria-hidden />
                </Enlace>
              </li>
            </ul>
          </section>
        </div>

        <section aria-labelledby="av">
          <h2 id="av" className="flex items-center gap-2 text-2xl font-medium"><Megaphone className="size-5 text-zinc-400" aria-hidden />Avisos</h2>
          {datos && datos.anuncios.length === 0 && <p className="mt-4 text-sm text-zinc-500">No hay avisos por ahora.</p>}
          <ul className="mt-3 divide-y divide-zinc-300 border-y border-zinc-300">
            {datos?.anuncios.map((a) => (
              <li key={a.id} className="py-4">
                <p className="text-xs text-zinc-500">{hace(a.creado)}</p>
                <p className="mt-0.5 font-medium">{a.titulo}</p>
                <p className="mt-1 whitespace-pre-line break-words text-[15px] leading-relaxed text-zinc-600">{a.mensaje}</p>
                {a.enlace && /^https:/.test(a.enlace) && <a href={a.enlace} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-medium text-brand-deep underline underline-offset-4">Abrir</a>}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
