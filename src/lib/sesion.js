import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'

/**
 * Sesión de Supabase + perfil (nombre y rol). `session` tiene la forma que ya usa el resto de la app:
 * { id, email, name, rol, admin } donde `admin` significa "puede abrir el panel" (administrador o profesor).
 */
export function useSesion() {
  const [auth, setAuth] = useState(undefined) // undefined = cargando, null = sin sesión
  const [perfil, setPerfil] = useState(null)
  const [recuperando, setRecuperando] = useState(false)

  useEffect(() => {
    if (!supabase) { setAuth(null); return }
    supabase.auth.getSession().then(({ data }) => setAuth(data.session ?? null))
    // Dentro de este callback solo se guarda estado: llamar a supabase desde aquí puede bloquear el cliente.
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      if (evento === 'PASSWORD_RECOVERY') setRecuperando(true)
      setAuth(s ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const uid = auth?.user?.id
  useEffect(() => {
    if (!uid) { setPerfil(null); return }
    let vivo = true
    supabase.from('perfiles').select('nombre, email, rol').eq('id', uid).maybeSingle().then(({ data }) => { if (vivo) setPerfil(data ?? { nombre: '', email: auth.user.email, rol: 'alumno' }) })
    return () => { vivo = false }
  }, [uid]) // eslint-disable-line react-hooks/exhaustive-deps

  const salir = useCallback(() => supabase?.auth.signOut(), [])
  const listaClave = useCallback(() => setRecuperando(false), [])

  const session = uid && perfil
    ? { id: uid, email: perfil.email || auth.user.email, name: perfil.nombre || (perfil.email || auth.user.email).split('@')[0], rol: perfil.rol, admin: perfil.rol === 'admin' || perfil.rol === 'profesor' }
    : null
  return { cargando: auth === undefined || (!!uid && !perfil), conSesion: !!uid, session, recuperando, listaClave, salir }
}
