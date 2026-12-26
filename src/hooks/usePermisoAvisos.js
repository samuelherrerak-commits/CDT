import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { pedirPermisoPush } from '../lib/onesignal'

const soportado = () => typeof window !== 'undefined' && 'Notification' in window

export function usePermisoAvisos() {
  const [permission, setPermission] = useState(soportado() ? Notification.permission : 'unsupported')
  const pedir = useCallback(async () => {
    if (!soportado()) return toast('Tu navegador no soporta notificaciones')
    const r = await pedirPermisoPush()
    setPermission(r)
    if (r === 'granted') toast.success('Avisos activados')
  }, [])
  return { permission, pedir }
}
