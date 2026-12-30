import { useCallback, useEffect, useState } from 'react'
import { Bell, Check, Loader2, RefreshCw, X } from 'lucide-react'
import { toast } from 'sonner'
import { diagnosticoPush, pedirPermisoPush, pushConfigurado, suscripcionPendiente } from '../lib/onesignal'

const iOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** Una fila: lo que se revisó y si está bien (verde), mal (naranja) o solo informa. */
function Fila({ nombre, valor, bien }) {
  return (
    <li className="flex items-start gap-3 py-3.5">
      <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${bien === true ? 'bg-[#DCEBEC] text-[#2F7378]' : bien === false ? 'bg-brand-tint text-brand-deep' : 'bg-zinc-100 text-zinc-500'}`} aria-hidden>
        {bien === true ? <Check className="size-4" /> : bien === false ? <X className="size-4" /> : <span className="size-1.5 rounded-full bg-current" />}
      </span>
      <div className="min-w-0 flex-1 text-[16px]"><p className="font-medium">{nombre}</p><p className="break-words text-zinc-600">{valor}</p></div>
    </li>
  )
}

/** Diagnóstico de los avisos en este aparato: qué falta para que le lleguen las notificaciones. */
export default function Avisos() {
  const [d, setD] = useState(null)
  const [trabajando, setTrabajando] = useState(false)
  const revisar = useCallback(async () => { setD(await diagnosticoPush()) }, [])
  useEffect(() => { revisar() }, [revisar])

  async function activar() {
    setTrabajando(true)
    try {
      const r = await pedirPermisoPush()
      if (r === 'granted') { toast.success('Permiso dado.'); const ok = await suscripcionPendiente(); if (!ok) toast.warning('El permiso está dado, pero el aparato no se registró en OneSignal. Mira el estado de abajo.') }
      else if (r === 'denied') toast.error('Bloqueado. Actívalo en Ajustes → Notificaciones → Centro MTH.')
      else toast('No apareció la solicitud. Cierra la app del todo y vuelve a intentarlo.')
    } finally { setTrabajando(false); await revisar() }
  }

  const ios = iOS()
  const listo = d && d.permiso === 'granted' && d.suscrito && d.conToken
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-4xl font-medium sm:text-5xl">Avisos en este aparato</h1>
      <p className="mt-2 text-[17px] text-zinc-600">Revisa por qué te llegan, o no, las notificaciones.</p>

      {!d ? <p className="mt-8 flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="size-4 animate-spin" aria-hidden />Revisando…</p> : (
        <>
          <p role="status" className={`mt-6 rounded-3xl border-[3px] border-[#1A1A1A] p-5 text-[18px] font-medium ${listo ? 'bg-[#DCEBEC]' : 'bg-[#F6E7C2]'}`}>
            {listo ? 'Todo listo: este aparato recibirá los avisos.' : !pushConfigurado ? 'Este sitio no tiene los avisos conectados.' : ios && !d.instalada ? 'En iPhone, abre la app desde el ícono de la pantalla de inicio, no desde Safari.' : d.permiso !== 'granted' ? 'Falta dar el permiso de notificaciones.' : 'El permiso está dado, pero el aparato aún no quedó registrado.'}
          </p>
          <ul className="tarjeta mt-5 divide-y divide-zinc-200 px-5">
            <Fila nombre="App en la pantalla de inicio" valor={d.instalada ? 'Sí' : ios ? 'No: en iPhone es obligatorio' : 'No (en computador no hace falta)'} bien={ios ? d.instalada : null} />
            <Fila nombre="Permiso de notificaciones" valor={{ granted: 'Dado', denied: 'Bloqueado', default: 'Aún no se ha pedido' }[d.permiso] ?? d.permiso} bien={d.permiso === 'granted'} />
            <Fila nombre="Service worker" valor={d.serviceWorker} bien={d.serviceWorker === 'activo'} />
            <Fila nombre="OneSignal en el sitio" valor={pushConfigurado ? `ID ${d.appId} · SDK ${d.sdk} · inicio ${d.init}` : 'Sin ID de OneSignal'} bien={pushConfigurado && d.init === 'ok'} />
            <Fila nombre="Aparato suscrito" valor={d.suscrito ? `Sí${d.idSuscripcion ? ` (${d.idSuscripcion})` : ''}${d.conToken ? '' : ', pero sin código de entrega'}` : 'No'} bien={d.suscrito && d.conToken} />
            <Fila nombre="Ligado a tu cuenta" valor={d.identificado ? 'Sí' : 'No'} bien={d.identificado} />
          </ul>
          {d.error && <p role="alert" className="mt-4 rounded-2xl bg-brand-tint p-4 text-[15px] text-brand-deep break-words">Detalle: {d.error}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={activar} disabled={trabajando || !pushConfigurado} className="btn-primario px-8 disabled:opacity-60">{trabajando ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Bell className="size-4" aria-hidden />}{d.permiso === 'granted' ? 'Registrar este aparato' : 'Activar avisos'}</button>
            <button type="button" onClick={revisar} className="btn-suave"><RefreshCw className="size-4" aria-hidden />Volver a revisar</button>
          </div>
        </>
      )}
    </div>
  )
}
