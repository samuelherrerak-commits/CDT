import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { pedirPermisoPush, pushConfigurado, suscripcionPendiente } from '../lib/onesignal'

const soportado = () => typeof window !== 'undefined' && 'Notification' in window

export function usePermisoAvisos() {
  const [permission, setPermission] = useState(soportado() ? Notification.permission : 'unsupported')
  const pedir = useCallback(async () => {
    if (!soportado()) return toast('Tu navegador no soporta notificaciones')
    const r = await pedirPermisoPush()
    setPermission(r)
    if (r === 'granted') {
      toast.success('Avisos activados')
      if (pushConfigurado) suscripcionPendiente().then((ok) => { if (!ok) toast.warning('Diste el permiso, pero este aparato aún no quedó registrado. Cierra la app del todo, ábrela otra vez y revisa en un minuto.') })
    } else if (r === 'denied') {
      toast.error('Los avisos quedaron bloqueados. Actívalos en Ajustes → Notificaciones → Centro MTH.')
    } else {
      toast('No apareció la solicitud. Cierra la app del todo, ábrela otra vez y vuelve a tocar Activar.')
    }
  }, [])
  return { permission, pedir }
}
