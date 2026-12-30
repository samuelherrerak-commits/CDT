import { useEffect, useState } from 'react'
import { Enlace } from '../lib/router'
import { listarRetosGestion, pagosPendientes } from './datos'
import { Cargando, Cifra } from './ui'

export default function Resumen({ session }) {
  const [retos, setRetos] = useState(null)
  const [pagos, setPagos] = useState(0)
  const [error, setError] = useState('')
  useEffect(() => {
    listarRetosGestion().then(setRetos).catch((e) => setError(e.message))
    if (session.rol === 'admin') pagosPendientes().then(setPagos).catch(() => {})
  }, [session.rol])

  if (!retos) return <Cargando error={error} />
  const inscritos = retos.reduce((n, r) => n + r.inscritos, 0)
  const borradores = retos.reduce((n, r) => n + r.borradores, 0)
  return (
    <div>
      <h1 className="text-4xl font-medium sm:text-5xl">Gestión</h1>
      <p className="mt-2 max-w-prose text-[17px] text-zinc-600">{session.rol === 'admin' ? 'Todos los retos de MTH, sus participantes y los avisos.' : 'Tus retos, sus participantes y los avisos.'}</p>

      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra valor={retos.length} texto="Retos" />
        <Cifra valor={inscritos} texto="Participantes activos" />
        <Cifra valor={borradores} texto="Días en borrador" aviso={borradores > 0} />
        {session.rol === 'admin' && <Enlace href="/gestion/pedidos" className="block"><Cifra valor={pagos} texto="Pagos por aprobar" aviso={pagos > 0} /></Enlace>}
      </div>

      <h2 className="mt-10 text-2xl font-medium">Retos</h2>
      {retos.length === 0
        ? <p className="tarjeta-sm mt-4 p-6 text-[16px] text-zinc-600">Aún no hay retos.</p>
        : (
          <ul className="mt-4 space-y-3">
            {retos.map((r) => (
              <li key={r.id} className="tarjeta flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="min-w-0">
                  <p className="text-xl font-medium" style={{ fontFamily: 'var(--font-display)' }}>{r.titulo}</p>
                  <p className="tnum mt-1 text-[15px] text-zinc-600">{r.inscritos} participantes · {r.publicadas} de {r.duracion_dias} días publicados{r.borradores ? ` · ${r.borradores} en borrador` : ''}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Enlace href={`/gestion/constructor/${r.slug}`} className="btn-suave btn-chico">Constructor</Enlace>
                  <Enlace href={`/gestion/participantes/${r.slug}`} className="btn-suave btn-chico">Participantes</Enlace>
                </div>
              </li>
            ))}
          </ul>
        )}

      {session.admin && session.rol === 'admin' && (
        <p className="mt-10 text-[15px] text-zinc-600">¿Buscas el seguimiento de la contabilidad del tiempo? Sigue en el <Enlace href="/admin" className="underline underline-offset-4">panel de la contabilidad</Enlace>.</p>
      )}
    </div>
  )
}
