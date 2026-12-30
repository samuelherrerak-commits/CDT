import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Flame, Megaphone, Wallet } from 'lucide-react'
import { cargarInicio } from './datos'
import { contarPendientes } from '../tienda/datos'
import TarjetaProducto from '../tienda/TarjetaProducto'
import { Enlace } from '../lib/router'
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
      <span className="h-1.5 w-40 overflow-hidden rounded-full bg-zinc-200">
        <motion.span className="block h-full rounded-full bg-brand" initial={{ width: 0 }} animate={{ width: `${Math.min(100, (valor / total) * 100)}%` }} transition={{ duration: 0.6, ease }} />
      </span>
      <span className="tnum text-sm text-zinc-500">{valor} de {total} días hechos</span>
    </span>
  )
}

/** Inicio: la actividad de hoy, mis retos, retos disponibles, otros ejercicios y avisos. */
export default function Inicio({ session }) {
  // v2: la forma de los datos cambió (tienda en vez de disponibles). Un guardado con otra forma se descarta, no se dibuja.
  const llave = `mth:inicio:v2:${session.id}`
  const [datos, setDatos] = useState(() => {
    const g = readLocal(llave, null)
    return g && Array.isArray(g.misRetos) && Array.isArray(g.tienda) && Array.isArray(g.anuncios) ? g : null
  })
  const [error, setError] = useState('')
  const [porRevisar, setPorRevisar] = useState(0)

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

  useEffect(() => { if (session.rol === 'admin') contarPendientes().then(setPorRevisar).catch(() => {}) }, [session.rol])

  const pendiente = datos?.misRetos.find((r) => r.hoy && !r.hoyHecha)
  return (
    <div>
      <h1 className="text-4xl font-medium sm:text-5xl">Hola, {session.name.split(' ')[0]}</h1>
      <p className="mt-2 text-[17px] text-zinc-500">Tu lugar en {NOMBRE}.</p>
      {error && !datos && <p role="alert" className="mt-6 max-w-prose text-sm text-brand-deep">No se pudo cargar: {error}</p>}
      {porRevisar > 0 && (
        <Enlace href="/gestion/pedidos" className="btn-press mt-6 flex max-w-xl items-center gap-3 rounded-2xl bg-[#F6E7C2] px-5 py-4 text-[15px] hover:bg-[#F2DEAE]">
          <Wallet className="size-5 shrink-0" aria-hidden /><span className="flex-1"><span className="font-medium">{porRevisar} {porRevisar === 1 ? 'pago' : 'pagos'} por revisar</span> · da acceso a quien ya pagó</span><ArrowRight className="size-4" aria-hidden />
        </Enlace>
      )}

      {pendiente && (
        <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease }} className="relative mt-8 overflow-hidden rounded-[32px] bg-gradient-to-br from-brand-tint via-[#FBEBDD] to-[#FBF1D9] p-6 shadow-[0_14px_34px_-14px_rgba(197,54,15,.28)] sm:p-9" aria-labelledby="hoy">
          <p id="hoy" className="text-sm font-medium text-brand-deep">Tu actividad de hoy · {pendiente.reto.titulo}</p>
          <h2 className="mt-2 max-w-[22em] text-3xl font-medium leading-[1.08] text-balance sm:text-[2.6rem]">Día {pendiente.dia}: {pendiente.hoy.titulo}</h2>
          {pendiente.racha > 0 && <p className="mt-3 inline-flex items-center gap-2 text-[15px] text-zinc-700"><Flame className="size-4 text-brand-deep" aria-hidden />{pendiente.racha} {pendiente.racha === 1 ? 'día seguido' : 'días seguidos'}: no la pierdas hoy.</p>}
          <Enlace href={`/retos/${pendiente.reto.slug}/hoy`} className="btn-primario mt-6">
            Hacer la actividad de hoy <ArrowRight className="size-4" aria-hidden />
          </Enlace>
        </motion.section>
      )}
      {datos && !pendiente && datos.misRetos.some((r) => r.hoyHecha) && <p className="tarjeta-sm mt-8 inline-flex items-center gap-2 px-5 py-3.5 text-[16px] text-zinc-700">Hoy ya cumpliste. Gracias.</p>}

      <div className="mt-12 grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-12">
          <section aria-labelledby="mis">
            <h2 id="mis" className="text-2xl font-medium">Mis retos</h2>
            {!datos && !error && <p className="mt-4 text-sm text-zinc-500">Cargando…</p>}
            {datos && datos.misRetos.length === 0 && <p className="mt-4 max-w-prose text-sm leading-relaxed text-zinc-500">Todavía no estás en ningún reto.{datos.tienda.length > 0 ? ' Elige uno en “Más de MTH”.' : ''}</p>}
            <ul className="mt-4 space-y-3">
              {datos?.misRetos.map((r) => (
                <li key={r.id}>
                  <Enlace href={`/retos/${r.reto.slug}`} className="tarjeta btn-press group flex items-start gap-5 p-5 transition-transform duration-300 ease-out-strong hover:-translate-y-0.5 sm:p-6">
                    <span className="min-w-0 flex-1">
                      <span className="block text-2xl font-medium transition-colors group-hover:text-brand-deep" style={{ fontFamily: 'var(--font-display)' }}>{r.reto.titulo}</span>
                      <span className="mt-1 block text-[15px] text-zinc-600">{r.dia > 0 ? `Día ${r.dia} de ${r.reto.duracion_dias}` : 'Empieza mañana'}{r.hoyHecha ? ' · hoy hecho' : ''}</span>
                      <Barra valor={r.hechas} total={r.reto.duracion_dias} />
                      {r.racha > 0 && <span className="mt-2 inline-flex items-center gap-1.5 text-sm text-brand-deep"><Flame className="size-4" aria-hidden />{r.racha} {r.racha === 1 ? 'día seguido' : 'días seguidos'}</span>}
                    </span>
                    <ArrowRight className="mt-2 size-5 shrink-0 text-zinc-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-brand-deep" aria-hidden />
                  </Enlace>
                </li>
              ))}
            </ul>
          </section>

          {datos && datos.tienda.length > 0 && (
            <section aria-labelledby="mas">
              <h2 id="mas" className="text-2xl font-medium">Más de MTH</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {datos.tienda.map((p) => <TarjetaProducto key={p.id} producto={p} />)}
              </div>
            </section>
          )}

          <section aria-labelledby="otros">
            <h2 id="otros" className="text-2xl font-medium">Otros ejercicios</h2>
            <ul className="mt-4 space-y-3">
              <li>
                <Enlace href="/e/contabilidad" className="tarjeta btn-press group flex items-start gap-5 p-5 transition-transform duration-300 ease-out-strong hover:-translate-y-0.5 sm:p-6">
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
          <h2 id="av" className="flex items-center gap-2 text-2xl font-medium"><Megaphone className="size-5 text-brand-deep" aria-hidden />Avisos</h2>
          {datos && datos.anuncios.length === 0 && <p className="mt-4 text-sm text-zinc-500">No hay avisos por ahora.</p>}
          <ul className="mt-4 space-y-3">
            {datos?.anuncios.map((a) => (
              <li key={a.id} className="tarjeta-sm p-5">
                <p className="text-xs text-zinc-500">{hace(a.creado)}</p>
                <p className="mt-0.5 font-medium">{a.titulo}</p>
                <p className="mt-1 whitespace-pre-line break-words text-[15px] leading-relaxed text-zinc-600">{a.mensaje}</p>
                {a.enlace && /^https:/.test(a.enlace) && <a href={a.enlace} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-medium text-brand-deep underline underline-offset-4">Abrir</a>}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="mt-10 text-[15px] text-zinc-500">¿No te llegan los avisos al teléfono? <Enlace href="/avisos" className="font-medium text-brand-deep underline underline-offset-4">Revisa este aparato</Enlace>.</p>
    </div>
  )
}
