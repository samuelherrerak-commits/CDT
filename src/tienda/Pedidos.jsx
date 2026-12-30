import { useCallback, useEffect, useState } from 'react'
import { Check, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { precio } from '../lib/dinero'
import { listarPedidos, resolverPedido } from './datos'
import { Enlace } from '../lib/router'

const FORMATO = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const fecha = (iso) => { const d = new Date(iso); return iso && !Number.isNaN(d.getTime()) ? FORMATO.format(d) : '—' }  // una fecha rota no debe dejar la pantalla en blanco
const ESTADO = { aprobado: 'Aprobado', rechazado: 'Rechazado' }

/** Pagos reportados por los alumnos. Aprobar da acceso al reto; rechazar deja que lo intenten de nuevo. */
export default function Pedidos() {
  const [lista, setLista] = useState(null)
  const [error, setError] = useState('')
  const [trabajando, setTrabajando] = useState('')
  const [confirmar, setConfirmar] = useState('') // id del pedido cuyo rechazo espera confirmación

  const cargar = useCallback(async () => { try { setLista(await listarPedidos()); setError('') } catch (e) { setError(e.message) } }, [])
  useEffect(() => { cargar() }, [cargar])

  async function resolver(id, aprobar) {
    setTrabajando(id); setConfirmar('')
    try { await resolverPedido(id, aprobar); toast.success(aprobar ? 'Aprobado: ya tiene acceso.' : 'Rechazado.'); await cargar() }
    catch (e) { toast.error(e.message); await cargar() }
    finally { setTrabajando('') }
  }

  const pendientes = lista?.filter((p) => p.estado === 'pendiente') ?? []
  const resueltos = lista?.filter((p) => p.estado !== 'pendiente') ?? []
  return (
    <div>
      <h1 className="text-4xl font-medium sm:text-5xl">Pagos</h1>
      <p className="mt-2 max-w-prose text-[17px] text-zinc-600">Revisa que el pago esté en tu cuenta con esa referencia y apruébalo: la persona entra al reto al instante.</p>
      {error && <p role="alert" className="mt-6 text-sm text-brand-deep">{/permission|row-level/i.test(error) ? 'Esta sección es solo para administradores.' : `No se pudo cargar: ${error}`}</p>}
      {!lista && !error && <p className="mt-6 text-sm text-zinc-500">Cargando…</p>}

      {lista && (
        <>
          <section className="mt-10" aria-labelledby="pend">
            <h2 id="pend" className="text-2xl font-medium">Por revisar <span className="tnum text-zinc-400">{pendientes.length}</span></h2>
            {pendientes.length === 0 && <p className="mt-4 text-sm text-zinc-500">No hay pagos pendientes.</p>}
            <ul className="mt-4 space-y-3">
              {pendientes.map((p) => (
                <li key={p.id} className="tarjeta flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-medium">{p.alumno?.nombre || 'Sin nombre'} <span className="text-[15px] font-normal text-zinc-500">· {p.alumno?.email}</span></p>
                    <p className="mt-0.5 text-[15px] text-zinc-700">{p.producto?.titulo} · <span className="tnum font-medium">{precio(p.monto_centavos, p.moneda)}</span></p>
                    <p className="mt-0.5 break-words text-sm text-zinc-500">{p.metodo} · ref. <span className="tnum text-zinc-800">{p.referencia}</span> · {fecha(p.creado)}</p>
                    {p.nota && <p className="mt-1 break-words text-sm text-zinc-600">“{p.nota}”</p>}
                  </div>
                  <div className="flex gap-2">
                    {confirmar === p.id
                      ? <button onClick={() => resolver(p.id, false)} disabled={!!trabajando} className="btn-press h-11 rounded-xl bg-zinc-900 px-4 text-sm font-medium text-zinc-100">Confirmar rechazo</button>
                      : <button onClick={() => setConfirmar(p.id)} disabled={!!trabajando} aria-label={`Rechazar el pago de ${p.alumno?.nombre}`} className="btn-press flex h-11 items-center gap-1.5 rounded-xl px-4 text-sm ring-1 ring-zinc-300 hover:bg-zinc-200"><X className="size-4" aria-hidden />Rechazar</button>}
                    <button onClick={() => resolver(p.id, true)} disabled={!!trabajando} aria-label={`Aprobar el pago de ${p.alumno?.nombre}`} className="btn-press flex h-11 items-center gap-1.5 rounded-xl bg-brand-deep px-5 text-sm font-medium text-white disabled:opacity-60">
                      {trabajando === p.id ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}Aprobar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {resueltos.length > 0 && (
            <section className="mt-12" aria-labelledby="res">
              <h2 id="res" className="text-2xl font-medium">Resueltos</h2>
              <ul className="mt-4 space-y-2">
                {resueltos.map((p) => (
                  <li key={p.id} className="tarjeta-sm flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-[15px]">
                    <span className="min-w-0"><span className="font-medium">{p.alumno?.nombre}</span> · {p.producto?.titulo} · <span className="tnum">{precio(p.monto_centavos, p.moneda)}</span> <span className="text-zinc-500">· ref. {p.referencia}</span></span>
                    <span className={p.estado === 'aprobado' ? 'text-teal' : 'text-zinc-500'}>{ESTADO[p.estado]}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
      <Enlace href="/" className="mt-10 inline-block text-sm text-zinc-500 underline underline-offset-4">Volver al inicio</Enlace>
    </div>
  )
}
