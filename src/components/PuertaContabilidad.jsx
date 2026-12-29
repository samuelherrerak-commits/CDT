import { useEffect, useState } from 'react'
import Login from './Login'
import Shell from './Shell'
import { api, clearSession, getSession, saveSession } from '../lib/api'
import { supabase } from '../lib/supabase'

/**
 * La contabilidad del tiempo y su panel todavía guardan los datos en Google Sheets, con su propia sesión.
 * Si ya iniciaste sesión en el Centro, esta puerta pide a Apps Script que te reconozca con esa misma sesión
 * (Apps Script la verifica con Supabase) y entras sin escribir nada. Solo si tu correo aún no tiene cuenta
 * en la contabilidad, o no hay conexión, aparece el formulario de siempre.
 * `hijos(sesionHeredada, salirDelSistemaAnterior)` devuelve lo que se muestra una vez dentro.
 */
export default function PuertaContabilidad({ session, onLogout, ancho, hijos }) {
  const [heredada, setHeredada] = useState(getSession)
  const [probando, setProbando] = useState(() => !getSession() && !!supabase)

  useEffect(() => {
    if (!probando) return
    let vivo = true
    ;(async () => {
      try {
        const { data } = await supabase.auth.getSession()
        const token = data?.session?.access_token
        if (!token) return
        const res = await api('login_supabase', { accessToken: token })
        const s = { token: res.token, name: res.name, email: res.email, admin: !!res.admin }
        saveSession(s)
        if (vivo) setHeredada(s)
      } catch { /* sin cuenta en la contabilidad o sin conexión: se muestra el formulario */ }
      finally { if (vivo) setProbando(false) }
    })()
    return () => { vivo = false }
  }, [probando])

  const salir = () => { clearSession(); setHeredada(null) }
  if (heredada) return hijos(heredada, salir, setHeredada)
  if (probando) return <Shell session={session} onLogout={onLogout} ancho={ancho || 'max-w-xl'}><p className="text-sm text-zinc-500">Entrando…</p></Shell>
  return <Shell session={session} onLogout={onLogout} ancho={ancho || 'max-w-xl'}><Login embebido onLogin={setHeredada} /></Shell>
}
