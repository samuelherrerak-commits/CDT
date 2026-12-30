import { useCallback, useEffect, useState } from 'react'
import { Loader2, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { navegar } from '../lib/router'
import { cambiarInscripcion, inscribirPorCorreo, listarParticipantes, listarRetosGestion } from './datos'
import { avance } from './reglas'
import { Cargando, campo, fechaCorta } from './ui'

const ESTADOS = { activa: 'Activa', completada: 'Terminó', pausada: 'Pausada', cancelada: 'Fuera del reto' }

export default function Participantes({ slug }) {
  const [retos, setRetos] = useState(null)
  const [lista, setLista] = useState(null)
  const [error, setError] = useState('')
  const [correo, setCorreo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [quitar, setQuitar] = useState('')

  useEffect(() => { listarRetosGestion().then(setRetos).catch((e) => setError(e.message)) }, [])
  const reto = retos?.find((r) => r.slug === slug) ?? retos?.[0]
  const cargar = useCallback(async () => {
    if (!reto) return
    try { setLista(await listarParticipantes(reto.id)); setError('') } catch (e) { setError(e.message) }
  }, [reto])
  useEffect(() => { setLista(null); cargar() }, [cargar])

  async function inscribir(e) {
    e.preventDefault(); setEnviando(true)
    try { const r = await inscribirPorCorreo(reto.id, correo); toast.success(`${r.nombre || 'La persona'} ${r.reactivada ? 'volvió al' : 'entró al'} reto.`); setCorreo(''); await cargar() }
    catch (err) { toast.error(err.message) } finally { setEnviando(false) }
  }
  async function cambiar(i, estado) {
    setQuitar('')
    try { await cambiarInscripcion(i.id, estado); toast.success(estado === 'cancelada' ? 'Salió del reto.' : 'Volvió al reto.'); await cargar() } catch (e) { toast.error(e.message) }
  }

  if (!retos) return <Cargando error={error} />
  if (!reto) return <p className="tarjeta-sm p-6 text-[16px] text-zinc-600">Aún no hay retos.</p>
  const alumnas = lista?.filter((i) => i.alumno?.rol === 'alumno' && i.estado !== 'cancelada') ?? []

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-medium sm:text-5xl">Participantes</h1>
          <p className="mt-2 text-[17px] text-zinc-600">{reto.titulo}{lista ? ` · ${alumnas.length} alumnos` : ''}</p>
        </div>
        {retos.length > 1 && <select value={reto.slug} onChange={(e) => navegar(`/gestion/participantes/${e.target.value}`)} aria-label="Reto" className={`${campo} sm:max-w-xs`}>{retos.map((r) => <option key={r.id} value={r.slug}>{r.titulo}</option>)}</select>}
      </div>

      <form onSubmit={inscribir} className="tarjeta-sm mt-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center" aria-label="Agregar una persona al reto">
        <input type="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} placeholder="Correo de la persona" aria-label="Correo de la persona" className={campo} />
        <button type="submit" disabled={enviando} className="btn-primario shrink-0">{enviando ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <UserPlus className="size-4" aria-hidden />}Agregar al reto</button>
      </form>

      {!lista ? <Cargando error={error} /> : lista.length === 0 ? <p className="tarjeta-sm mt-6 p-6 text-[16px] text-zinc-600">Nadie está en este reto todavía.</p> : (
        <ul className="mt-6 space-y-3">
          {lista.map((i) => {
            const a = avance({ dia: i.dia, duracion: reto.duracion_dias, entregas: i.entregas })
            const fuera = i.estado === 'cancelada'
            return (
              <li key={i.id} className={`tarjeta flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between ${fuera ? 'opacity-60' : ''}`}>
                <div className="min-w-0 sm:flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-lg font-medium" style={{ fontFamily: 'var(--font-display)' }}>
                    {i.alumno?.nombre || i.alumno?.email}
                    {i.alumno?.rol !== 'alumno' && <span className="rounded-full bg-zinc-200 px-2.5 py-0.5 font-sans text-xs font-medium text-zinc-700">Equipo</span>}
                    <span className={`rounded-full px-2.5 py-0.5 font-sans text-xs font-medium ${fuera || i.estado === 'pausada' ? 'bg-zinc-200 text-zinc-600' : a.alDia ? 'bg-[#DCEBEC] text-zinc-800' : 'bg-brand-tint text-brand-deep'}`}>{fuera || i.estado !== 'activa' ? ESTADOS[i.estado] : a.alDia ? 'Al día' : 'Atrasada'}</span>
                  </p>
                  <p className="mt-0.5 truncate text-[14px] text-zinc-500">{i.alumno?.email} · empezó el {fechaCorta(i.fecha_inicio ? `${i.fecha_inicio}T12:00:00` : null)}</p>
                </div>
                <div className="sm:w-72">
                  <p className="tnum text-[14px] text-zinc-600">{a.hechas} de {reto.duracion_dias} días hechos{a.hoy ? ` · va en el día ${a.hoy}` : ' · aún no empieza'}</p>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-zinc-200" role="progressbar" aria-valuenow={a.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Avance de ${i.alumno?.nombre || 'la persona'}`}><div className="h-full rounded-full bg-brand-deep" style={{ width: `${a.pct}%` }} /></div>
                </div>
                {fuera
                  ? <button type="button" onClick={() => cambiar(i, 'activa')} className="btn-suave btn-chico shrink-0">Volver a agregar</button>
                  : quitar === i.id
                    ? <button type="button" onClick={() => cambiar(i, 'cancelada')} className="btn-primario btn-chico shrink-0">Confirmar salida</button>
                    : <button type="button" onClick={() => setQuitar(i.id)} className="btn-suave btn-chico shrink-0" aria-label={`Sacar a ${i.alumno?.nombre || 'la persona'} del reto`}>Sacar</button>}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
