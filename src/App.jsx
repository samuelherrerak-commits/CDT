import { Suspense, useCallback, useEffect } from 'react'
import { Toaster } from 'sonner'
import { clearSession } from './lib/api'
import { navegar, useRuta } from './lib/router'
import { identificarPush, olvidarPush } from './lib/onesignal'
import { useSesion } from './lib/sesion'
import { PANTALLAS } from './ejercicios'
import Acceso, { NuevaClave } from './components/Acceso'
import Shell from './components/Shell'
import PuertaContabilidad from './components/PuertaContabilidad'
import Admin from './components/admin/Admin'
import Inicio from './classroom/Inicio'
import Reto from './classroom/Reto'
import Actividad from './classroom/Actividad'
import Landing from './tienda/Landing'
import Producto from './tienda/Producto'
import Gestion from './gestion/Gestion'
import MarcoPublico from './tienda/MarcoPublico'
import Avisos from './components/Avisos'

const PRODUCTO = /^\/p\/([a-z0-9-]+)\/?$/
const RETO = /^\/retos\/([a-z0-9-]+)(?:\/(hoy)|\/dia\/(\d+))?\/?$/

export default function App() {
  const { cargando, conSesion, session, recuperando, listaClave, salir } = useSesion()
  const ruta = useRuta()

  const logout = useCallback(async () => { olvidarPush(); clearSession(); await salir(); navegar('/', true) }, [salir])

  // Los avisos push se asocian al correo de la persona (external_id de OneSignal).
  useEffect(() => { if (session?.email) identificarPush(session.email) }, [session?.email])

  // Quien entra por una página privada o desde un producto vuelve ahí al terminar de iniciar sesión (también tras Google).
  useEffect(() => {
    if (cargando || session) return
    if (ruta !== '/' && ruta !== '/entrar' && !PRODUCTO.test(ruta)) sessionStorage.setItem('mth:next', ruta + location.search)
  }, [cargando, session, ruta])
  useEffect(() => {
    if (!session) return
    const next = sessionStorage.getItem('mth:next')
    if (next && (ruta === '/' || ruta === '/entrar')) { sessionStorage.removeItem('mth:next'); navegar(next, true) }
    else if (ruta === '/entrar') navegar('/', true)
  }, [session, ruta])

  // Enlaces antiguos (?registrar=1 / ?sueno=1 en la raíz) y avisos locales: llevan a la contabilidad del tiempo.
  useEffect(() => {
    if (ruta === '/' && /[?&](registrar|sueno)=/.test(location.search)) navegar('/e/contabilidad' + location.search, true)
  }, [ruta])
  useEffect(() => {
    const onSw = (e) => {
      if (e.data?.type !== 'registrar' || location.pathname === '/e/contabilidad') return
      navegar(`/e/contabilidad?${e.data.kind === 'despertar' ? 'sueno' : 'registrar'}=1`)
    }
    navigator.serviceWorker?.addEventListener('message', onSw)
    return () => navigator.serviceWorker?.removeEventListener('message', onSw)
  }, [])

  let vista
  if (recuperando && conSesion) {
    vista = <NuevaClave onListo={listaClave} />
  } else if (cargando) {
    vista = <p className="grid min-h-dvh place-items-center text-sm text-zinc-500">Cargando…</p>
  } else if (!session) {
    const m = ruta.match(PRODUCTO)
    vista = m ? <MarcoPublico><Producto slug={m[1]} session={null} /></MarcoPublico>
      : ruta === '/' ? <Landing />
      : <Acceso />
  } else if (ruta === '/gestion' || ruta.startsWith('/gestion/')) {
    vista = (
      <Shell session={session} onLogout={logout} ancho="max-w-6xl">
        {session.admin ? <Gestion ruta={ruta.replace(/\/$/, '')} session={session} /> : <p className="text-sm text-zinc-600">Esta sección es solo para el equipo del curso.</p>}
      </Shell>
    )
  } else if (ruta === '/avisos') {
    vista = <Shell session={session} onLogout={logout} ancho="max-w-xl"><Avisos /></Shell>
  } else if (PRODUCTO.test(ruta)) {
    vista = <Shell session={session} onLogout={logout} ancho="max-w-6xl"><Producto slug={ruta.match(PRODUCTO)[1]} session={session} /></Shell>
  } else if (ruta.startsWith('/admin')) {
    vista = !session.admin
      ? <Shell session={session} onLogout={logout}><p className="text-sm text-zinc-600">Esta sección es solo para el equipo del curso.</p></Shell>
      : <PuertaContabilidad session={session} onLogout={logout} hijos={(h, salirH) => (
          h.admin ? <Admin session={h} onLogout={salirH} onSalir={() => navegar('/')} />
            : <Shell session={session} onLogout={logout}><p className="text-sm text-zinc-600">Esta cuenta del sistema anterior no es de administrador.</p></Shell>
        )} />
  } else if (ruta.startsWith('/e/')) {
    const Pantalla = PANTALLAS[ruta.split('/')[2]]
    vista = !Pantalla
      ? <Shell session={session} onLogout={logout}><p className="text-sm text-zinc-600">Ese ejercicio no existe o aún no está disponible.</p></Shell>
      : <PuertaContabilidad session={session} onLogout={logout} hijos={(h, salirH, setH) => (
          <Shell session={session} onLogout={logout} ancho="max-w-xl">
            <Suspense fallback={<p className="text-sm text-zinc-500">Cargando…</p>}>
              <Pantalla session={h} onLogout={salirH} onAdmin={(v) => setH((x) => (x && !!x.admin !== v ? { ...x, admin: v } : x))} />
            </Suspense>
          </Shell>
        )} />
  } else if (RETO.test(ruta)) {
    const [, slug, hoy, n] = ruta.match(RETO)
    // La actividad del día ocupa toda la pantalla (sin el marco de la app); el mapa del reto sí lleva el marco.
    vista = hoy || n
      ? <Actividad slug={slug} dia={hoy ? 'hoy' : Number(n)} session={session} onLogout={logout} />
      : <Shell session={session} onLogout={logout} ancho="max-w-5xl"><Reto slug={slug} session={session} /></Shell>
  } else {
    vista = <Shell session={session} onLogout={logout}><Inicio session={session} /></Shell>
  }

  return (
    <>
      {vista}
      <Toaster position="top-center" theme="light" toastOptions={{ className: '!rounded-2xl !font-sans' }} />
    </>
  )
}
