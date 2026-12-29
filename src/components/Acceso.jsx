import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { supabase, configurado } from '../lib/supabase'
import { NOMBRE } from '../marca'
import Manchas from './Manchas'

const field =
  'w-full rounded-2xl bg-zinc-100 px-4 py-3.5 text-[16px] outline-none ring-1 ring-transparent transition-shadow placeholder:text-zinc-400 focus:bg-white focus:ring-brand'
const ease = [0.23, 1, 0.32, 1]
const rise = (i) => ({ initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, ease, delay: i * 0.06 } })

/** Mensajes de Supabase Auth en español claro. */
export function traducirError(m = '') {
  if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos. Si te registraste con Google, usa el botón de Google.'
  if (/Email not confirmed/i.test(m)) return 'Falta confirmar tu correo. Revisa tu bandeja (y el spam) y toca el enlace.'
  if (/already registered|already been registered/i.test(m)) return 'Ese correo ya tiene cuenta. Entra, o usa "Olvidé mi contraseña".'
  if (/provider is not enabled|Unsupported provider/i.test(m)) return 'El acceso con Google todavía no está activado. Usa tu correo y contraseña.'
  if (/rate limit|too many/i.test(m)) return 'Demasiados intentos. Espera unos minutos y vuelve a probar.'
  if (/at least \d+ characters|weak/i.test(m)) return 'La contraseña es muy corta. Usa al menos 8 caracteres.'
  if (/fetch|network/i.test(m)) return 'Sin conexión. Revisa tu internet.'
  return m || 'Algo salió mal. Inténtalo de nuevo.'
}

const Google = () => (
  <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
    <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24Z" />
    <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.8V6.5H1.4a12 12 0 0 0 0 11l4-3.1Z" />
    <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.5l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z" />
  </svg>
)

export default function Acceso() {
  const [modo, setModo] = useState('entrar') // entrar | crear | olvide
  const [form, setForm] = useState({ nombre: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [cargando, setCargando] = useState('') // '' | 'google' | 'correo'
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const cambiar = (m) => { setModo(m); setError(''); setAviso('') }

  async function conGoogle() {
    setError(''); setCargando('google')
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin } })
    if (error) { setError(traducirError(error.message)); setCargando('') }
  }

  async function enviar(e) {
    e.preventDefault()
    setError(''); setAviso(''); setCargando('correo')
    const email = form.email.trim().toLowerCase()
    try {
      if (modo === 'olvide') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin })
        if (error) throw error
        setAviso('Si ese correo tiene cuenta, te enviamos un enlace para crear una contraseña nueva.')
      } else if (modo === 'crear') {
        const { data, error } = await supabase.auth.signUp({ email, password: form.password, options: { data: { nombre: form.nombre.trim() }, emailRedirectTo: location.origin } })
        if (error) throw error
        if (!data.session) setAviso('Te enviamos un correo para confirmar tu cuenta. Toca el enlace y vuelve aquí.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: form.password })
        if (error) throw error
      }
    } catch (err) {
      setError(traducirError(err.message))
    } finally {
      setCargando('')
    }
  }

  if (!configurado) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-12">
        <img src="/logo-mth.png" alt="MTH" width="191" height="106" className="-ml-2 h-[88px] w-auto self-start" />
        <p className="mt-8 text-[15px] leading-relaxed text-zinc-600">Falta configurar el sitio: define <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_KEY</code> en Render y vuelve a desplegar.</p>
      </main>
    )
  }

  const crear = modo === 'crear', olvide = modo === 'olvide'
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10 sm:px-6">
      <Manchas />
      <div className="tarjeta px-6 py-9 sm:px-9">
      <motion.img {...rise(0)} src="/logo-mth.png" alt="MTH · Medición y Talento Humano" width="191" height="106" className="-ml-2 h-[88px] w-auto self-start" />
      <motion.h1 {...rise(1)} className="mt-8 text-[2.5rem] font-medium leading-[1.05] text-balance">{NOMBRE}</motion.h1>
      <motion.p {...rise(2)} className="mt-4 max-w-[34ch] text-[15px] leading-relaxed text-zinc-500 text-pretty">
        Tus retos y ejercicios, la actividad de cada día y tu progreso, en un solo lugar.
      </motion.p>

      <motion.div {...rise(3)} className="mt-9">
        {!olvide && (
          <>
            <button type="button" onClick={conGoogle} disabled={!!cargando} className="btn-press flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-white font-medium ring-1 ring-zinc-300 hover:bg-zinc-50 disabled:opacity-60">
              {cargando === 'google' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Google />}
              Continuar con Google
            </button>
            <div className="my-5 flex items-center gap-3 text-xs text-zinc-400" aria-hidden><span className="h-px flex-1 bg-zinc-300" />o con tu correo<span className="h-px flex-1 bg-zinc-300" /></div>
          </>
        )}

        <form onSubmit={enviar} className="space-y-3">
          <AnimatePresence initial={false}>
            {crear && (
              <motion.div key="nombre" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease }} className="-m-0.5 overflow-hidden p-0.5">
                <input className={field} placeholder="Nombre" autoComplete="name" required value={form.nombre} onChange={set('nombre')} />
              </motion.div>
            )}
          </AnimatePresence>
          <input className={field} type="email" placeholder="Correo" autoComplete="email" required value={form.email} onChange={set('email')} />
          {!olvide && <input className={field} type="password" placeholder="Contraseña" autoComplete={crear ? 'new-password' : 'current-password'} minLength={8} required value={form.password} onChange={set('password')} />}

          <p role="alert" className="min-h-5 text-sm text-brand-deep">{error}</p>
          {aviso && <p role="status" className="rounded-xl bg-brand-tint/60 px-4 py-3 text-sm leading-relaxed text-zinc-700 text-pretty">{aviso}</p>}

          <button disabled={!!cargando} className="btn-primario w-full disabled:opacity-60">
            {cargando === 'correo' && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {olvide ? 'Enviarme el enlace' : crear ? 'Crear cuenta' : 'Entrar'}
          </button>
        </form>
      </motion.div>

      <motion.div {...rise(4)} className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-zinc-500">
        <button type="button" onClick={() => cambiar(crear || olvide ? 'entrar' : 'crear')} className="underline decoration-zinc-300 underline-offset-4 hover:text-zinc-900">
          {crear || olvide ? 'Ya tengo cuenta' : 'Primera vez · crear cuenta'}
        </button>
        {modo === 'entrar' && <button type="button" onClick={() => cambiar('olvide')} className="underline decoration-zinc-300 underline-offset-4 hover:text-zinc-900">Olvidé mi contraseña</button>}
      </motion.div>
      </div>
    </main>
  )
}

/** Pantalla a la que llega quien toca el enlace "crear contraseña nueva" del correo. */
export function NuevaClave({ onListo }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  async function enviar(e) {
    e.preventDefault(); setError(''); setCargando(true)
    const { error } = await supabase.auth.updateUser({ password })
    setCargando(false)
    if (error) setError(traducirError(error.message)); else onListo()
  }
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10 sm:px-6">
      <Manchas />
      <div className="tarjeta px-6 py-9 sm:px-9">
      <img src="/logo-mth.png" alt="MTH" width="191" height="106" className="-ml-2 h-[88px] w-auto self-start" />
      <h1 className="mt-8 text-[2rem] font-medium leading-[1.05] text-balance">Crea tu contraseña nueva</h1>
      <form onSubmit={enviar} className="mt-8 space-y-3">
        <input className={field} type="password" placeholder="Contraseña nueva (mínimo 8)" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
        <p role="alert" className="min-h-5 text-sm text-brand-deep">{error}</p>
        <button disabled={cargando} className="btn-primario w-full disabled:opacity-60">
          {cargando && <Loader2 className="size-4 animate-spin" aria-hidden />}Guardar y entrar
        </button>
      </form>
      </div>
    </main>
  )
}
