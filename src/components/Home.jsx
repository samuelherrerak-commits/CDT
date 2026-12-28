import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Megaphone } from 'lucide-react'
import { toast } from 'sonner'
import { api, readLocal, writeLocal } from '../lib/api'
import { Enlace } from '../lib/router'
import { PANTALLAS } from '../ejercicios'
import { NOMBRE } from '../marca'

const ease = [0.23, 1, 0.32, 1]
const META_DIAS = 14

/** Explica la causa real: un backend sin Centro.gs responde "Acción no válida", y eso no es un problema de conexión. */
function mensajeError(m) {
  if (/Acción no válida/.test(m)) return 'El servidor todavía no tiene el código del Centro. Falta pegar Centro.gs en Apps Script y publicar una nueva versión de la implementación (o la dirección VITE_API_URL apunta a un backend antiguo).'
  if (/Falta configurar/.test(m)) return 'Falta configurar VITE_API_URL en Render.'
  if (/conexión/.test(m)) return 'No se pudo conectar con el servidor. Revisa tu conexión.'
  return `No se pudo cargar: ${m}`
}

function hace(iso) {
  const d = new Date(iso)
  if (Number.isNaN(+d)) return ''
  const dias = Math.floor((Date.now() - d.getTime()) / 86400000)
  if (dias <= 0) return 'Hoy'
  if (dias === 1) return 'Ayer'
  if (dias < 7) return `Hace ${dias} días`
  return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' }).format(d)
}

/** Pantalla de inicio: accesos directos a los ejercicios publicados y los avisos del profesor. */
export default function Home({ session, onAdmin, onLogout }) {
  const llave = `mth:hub:${session.email}`
  const [datos, setDatos] = useState(() => readLocal(llave, null))
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    try {
      const r = await api('hub')
      const d = { ejercicios: r.ejercicios, anuncios: r.anuncios }
      setDatos(d); setError(''); writeLocal(llave, d)
      if (r.admin !== undefined) onAdmin(r.admin)
    } catch (e) {
      if (e.auth) { toast.error('Tu sesión expiró, entra de nuevo'); onLogout() } else setError(e.message || 'Error desconocido')
    }
  }, [llave, onAdmin, onLogout])
  useEffect(() => { cargar() }, [cargar])
  useEffect(() => {
    const f = () => document.visibilityState === 'visible' && cargar()
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [cargar])

  return (
    <div>
      <h1 className="text-4xl font-medium sm:text-5xl">Hola, {session.name.split(' ')[0]}</h1>
      <p className="mt-2 text-[17px] text-zinc-500">Tus ejercicios en {NOMBRE}.</p>

      <div className="mt-10 grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section aria-labelledby="ej">
          <h2 id="ej" className="text-2xl font-medium">Ejercicios</h2>
          {!datos && <p className="mt-4 max-w-prose text-sm leading-relaxed text-zinc-500">{error ? mensajeError(error) : 'Cargando…'}</p>}
          {datos && datos.ejercicios.length === 0 && <p className="mt-4 text-sm text-zinc-500">Todavía no hay ejercicios publicados.</p>}
          <ul className="mt-3 divide-y divide-zinc-300 border-y border-zinc-300">
            {datos?.ejercicios.map((e, i) => {
              const interno = !e.url && PANTALLAS[e.id]
              const p = e.progreso
              const contenido = (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block text-2xl font-medium transition-colors group-hover:text-brand-deep" style={{ fontFamily: 'var(--font-display)' }}>{e.titulo}</span>
                    {e.descripcion && <span className="mt-1 block max-w-prose text-[15px] leading-relaxed text-zinc-600 text-pretty">{e.descripcion}</span>}
                    {p && (
                      <span className="mt-3 flex items-center gap-3">
                        <span className="h-1 w-40 overflow-hidden rounded-full bg-zinc-200">
                          <motion.span className="block h-full rounded-full bg-brand" initial={{ width: 0 }} animate={{ width: `${Math.min(100, (p.diasCompletos / META_DIAS) * 100)}%` }} transition={{ duration: 0.6, ease }} />
                        </span>
                        <span className="tnum text-sm text-zinc-500">{p.diasCompletos} de {META_DIAS} días completos</span>
                      </span>
                    )}
                    {!interno && e.url && <span className="mt-2 block text-xs text-zinc-400">Se abre en otro sitio</span>}
                    {!interno && !e.url && <span className="mt-2 block text-xs text-zinc-500">Disponible pronto</span>}
                  </span>
                  <ArrowRight className="mt-2 size-5 shrink-0 text-zinc-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-brand-deep" aria-hidden />
                </>
              )
              const clase = 'btn-press group flex items-start gap-5 py-6'
              return (
                <motion.li key={e.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease, delay: i * 0.05 }}>
                  {interno
                    ? <Enlace href={`/e/${e.id}`} className={clase}>{contenido}</Enlace>
                    : e.url ? <a href={e.url} target="_blank" rel="noopener noreferrer" className={clase}>{contenido}</a>
                    : <div className={`${clase} opacity-60`} title="Este ejercicio aún no está disponible en la app">{contenido}</div>}
                </motion.li>
              )
            })}
          </ul>
        </section>

        <section aria-labelledby="av">
          <h2 id="av" className="flex items-center gap-2 text-2xl font-medium"><Megaphone className="size-5 text-zinc-400" aria-hidden />Avisos</h2>
          {datos && datos.anuncios.length === 0 && <p className="mt-4 text-sm text-zinc-500">No hay avisos por ahora.</p>}
          <ul className="mt-3 divide-y divide-zinc-300 border-y border-zinc-300">
            {datos?.anuncios.map((a) => (
              <li key={a.id} className="py-4">
                <p className="text-xs text-zinc-500">{hace(a.fecha)}</p>
                <p className="mt-0.5 font-medium">{a.titulo}</p>
                <p className="mt-1 whitespace-pre-line break-words text-[15px] leading-relaxed text-zinc-600">{a.mensaje}</p>
                {a.enlace && (/^https:/.test(a.enlace)
                  ? <a href={a.enlace} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-medium text-brand-deep underline underline-offset-4">Abrir</a>
                  : <Enlace href={a.enlace} className="mt-2 inline-block text-sm font-medium text-brand-deep underline underline-offset-4">Abrir</Enlace>)}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
