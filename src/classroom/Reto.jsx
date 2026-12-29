import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, Lock } from 'lucide-react'
import { cargarReto } from './datos'
import { estadoDia, racha } from './reglas'
import { Enlace } from '../lib/router'

const ease = [0.23, 1, 0.32, 1]

/** Un reto: sus etapas y el mapa de días. Cada día muestra si ya se hizo, si toca hoy o si todavía no se abre. */
export default function Reto({ slug, session }) {
  const [d, setD] = useState(undefined) // undefined = cargando, null = no existe
  const [error, setError] = useState('')
  useEffect(() => { cargarReto(slug, session.id).then(setD).catch((e) => setError(e.message)) }, [slug, session.id])

  if (error) return <p role="alert" className="text-sm text-brand-deep">No se pudo cargar: {error}</p>
  if (d === undefined) return <p className="text-sm text-zinc-500">Cargando…</p>
  if (d === null) return <p className="text-sm text-zinc-600">Ese reto no existe o no está disponible.</p>

  const { reto, ins, etapas, actividades, dia: hoy, entregas, producto } = d
  const hechas = new Set(entregas.filter((e) => e.completada_en).map((e) => e.actividad_id))
  const porDia = new Map(actividades.map((a) => [a.dia, a]))
  const diasHechos = new Set(actividades.filter((a) => hechas.has(a.id)).map((a) => a.dia))
  const dias = Array.from({ length: reto.duracion_dias }, (_, i) => i + 1)

  return (
    <div>
      <Enlace href="/" className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="size-4" aria-hidden />Inicio</Enlace>
      <h1 className="mt-3 text-4xl font-medium text-balance sm:text-5xl">{reto.titulo}</h1>
      {reto.subtitulo && <p className="mt-2 text-[17px] text-zinc-500">{reto.subtitulo}</p>}
      {reto.descripcion && <p className="mt-5 max-w-prose text-[16px] leading-relaxed text-zinc-700 text-pretty">{reto.descripcion}</p>}

      {!ins && (
        <div className="mt-8">
          {producto
            ? <Enlace href={`/p/${producto.slug}`} className="btn-primario">Ver cómo unirme <ArrowRight className="size-4" aria-hidden /></Enlace>
            : <p className="text-sm text-zinc-500">Este reto es por invitación.</p>}
        </div>
      )}

      {ins && (
        <>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
            {hoy > 0 && porDia.has(hoy) && !diasHechos.has(hoy) && (
              <Enlace href={`/retos/${slug}/hoy`} className="btn-primario">Hacer la actividad de hoy <ArrowRight className="size-4" aria-hidden /></Enlace>
            )}
            <dl className="flex flex-wrap gap-3 text-sm text-zinc-500">
              {[['Día', `${Math.max(hoy, 0)} de ${reto.duracion_dias}`], ['Hechos', diasHechos.size], ['Racha', racha(hoy, diasHechos)]].map(([t, v]) => (
                <div key={t} className="tarjeta-sm min-w-[6.5rem] px-4 py-3"><dt>{t}</dt><dd className="tnum text-xl font-medium text-zinc-900">{v}</dd></div>
              ))}
            </dl>
          </div>

          <div className="mt-10 space-y-4">
            {etapas.map((e) => (
              <section key={e.id} aria-labelledby={`e${e.id}`} className="tarjeta p-5 sm:p-8">
                <h2 id={`e${e.id}`} className="text-2xl font-medium">Etapa {e.orden}: {e.titulo}</h2>
                <p className="mt-1 max-w-prose text-[15px] leading-relaxed text-zinc-600 text-pretty">{e.objetivo} <span className="text-zinc-400">· días {e.dia_desde} a {e.dia_hasta}</span></p>
                <ol className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2">
                  {dias.filter((n) => n >= e.dia_desde && n <= e.dia_hasta).map((n, i) => {
                    const a = porDia.get(n)
                    const estado = estadoDia({ dia: n, hoy, hayActividad: !!a, completada: !!a && hechas.has(a.id) })
                    const abre = estado === 'hecho' || estado === 'hoy' || estado === 'pendiente'
                    const clases = {
                      hecho: 'bg-[#DCEBEC] text-zinc-900 ring-teal/30', hoy: 'bg-brand-deep text-white ring-brand-deep shadow-[0_8px_18px_-6px_rgba(197,54,15,.55)]',
                      pendiente: 'bg-brand-tint text-zinc-900 ring-brand/40', vacio: 'border border-dashed border-zinc-300 text-zinc-400 ring-transparent', futuro: 'bg-zinc-100 text-zinc-400 ring-transparent',
                    }[estado]
                    const etiqueta = { hecho: 'hecho', hoy: 'hoy', pendiente: 'pendiente', vacio: 'sin actividad', futuro: 'aún no se abre' }[estado]
                    const caja = (
                      <motion.span initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25, ease, delay: i * 0.015 }}
                        className={`relative grid aspect-square min-h-11 place-items-center rounded-2xl text-sm font-medium ring-1 ${clases}`}>
                        <span className="tnum">{n}</span>
                        {estado === 'hecho' && <Check className="absolute right-1 top-1 size-3 text-teal" aria-hidden />}
                        {estado === 'futuro' && <Lock className="absolute right-1 top-1 size-3" aria-hidden />}
                      </motion.span>
                    )
                    return (
                      <li key={n} title={a ? `Día ${n}: ${a.titulo}` : `Día ${n}`}>
                        {abre
                          ? <Enlace href={`/retos/${slug}/dia/${n}`} aria-label={`Día ${n}, ${a.titulo}, ${etiqueta}`} className="btn-press block">{caja}</Enlace>
                          : <span role="img" aria-label={`Día ${n}, ${etiqueta}`} className="block">{caja}</span>}
                      </li>
                    )
                  })}
                </ol>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
