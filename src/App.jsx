import { Suspense, useCallback, useEffect, useState } from 'react'
import { Toaster } from 'sonner'
import { clearSession, getSession } from './lib/api'
import { navegar, useRuta } from './lib/router'
import { identificarPush, olvidarPush } from './lib/onesignal'
import { PANTALLAS } from './ejercicios'
import Login from './components/Login'
import Shell from './components/Shell'
import Home from './components/Home'
import Admin from './components/admin/Admin'

export default function App() {
  const [session, setSession] = useState(getSession)
  const ruta = useRuta()

  const logout = useCallback(() => { olvidarPush(); clearSession(); setSession(null); navegar('/', true) }, [])
  const entrar = useCallback((s) => setSession(s), [])
  // El servidor es quien dice si la cuenta es de administrador (columna Rol de la hoja); se refleja sin volver a entrar.
  const onAdmin = useCallback((v) => setSession((s) => (s && !!s.admin !== v ? { ...s, admin: v } : s)), [])

  // Los avisos push se asocian al correo de la persona (external_id de OneSignal).
  useEffect(() => { if (session?.email) identificarPush(session.email) }, [session?.email])

  // Enlaces antiguos (?registrar=1 / ?sueno=1 en la raíz) y avisos locales: llevan a la contabilidad del tiempo.
  useEffect(() => {
    if (ruta === '/' && /[?&](registrar|sueno)=/.test(location.search)) navegar('/e/contabilidad' + location.search, true)
  }, [ruta])
  useEffect(() => {
    const onSw = (e) => {
      if (e.data?.type !== 'registrar' || location.pathname === '/e/contabilidad') return // dentro del módulo lo atiende él
      navegar(`/e/contabilidad?${e.data.kind === 'despertar' ? 'sueno' : 'registrar'}=1`)
    }
    navigator.serviceWorker?.addEventListener('message', onSw)
    return () => navigator.serviceWorker?.removeEventListener('message', onSw)
  }, [])

  let vista
  if (!session) {
    vista = <Login onLogin={entrar} />
  } else if (ruta.startsWith('/admin')) {
    vista = session.admin ? <Admin session={session} onLogout={logout} onSalir={() => navegar('/')} /> : <Shell session={session} onLogout={logout}><p className="text-sm text-zinc-600">Esta sección es solo para administradores.</p></Shell>
  } else if (ruta.startsWith('/e/')) {
    const Pantalla = PANTALLAS[ruta.split('/')[2]]
    vista = (
      <Shell session={session} onLogout={logout} ancho="max-w-xl">
        {Pantalla
          ? <Suspense fallback={<p className="text-sm text-zinc-500">Cargando…</p>}><Pantalla session={session} onLogout={logout} onAdmin={onAdmin} /></Suspense>
          : <p className="text-sm text-zinc-600">Ese ejercicio no existe o aún no está disponible.</p>}
      </Shell>
    )
  } else {
    vista = <Shell session={session} onLogout={logout}><Home session={session} onAdmin={onAdmin} onLogout={logout} /></Shell>
  }

  return (
    <>
      {vista}
      <Toaster position="top-center" theme="light" toastOptions={{ className: '!rounded-2xl !font-sans' }} />
    </>
  )
}
