import { LayoutDashboard, LogOut, Wallet } from 'lucide-react'
import { Enlace } from '../lib/router'
import { usePermisoAvisos } from '../hooks/usePermisoAvisos'
import ReminderBanner from './ReminderBanner'
import { NOMBRE } from '../marca'

/** Marco común de todas las pantallas del centro: logo, persona, panel (si es admin), salir y activar avisos. */
export default function Shell({ session, onLogout, children, ancho = 'max-w-5xl' }) {
  const { permission, pedir } = usePermisoAvisos()
  return (
    <div className={`mx-auto min-h-dvh ${ancho} px-5 pb-16 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-8`}>
      <header className="flex items-center justify-between">
        <Enlace href="/" aria-label={`${NOMBRE}: inicio`}>
          <img src="/logo-mth.png" alt="MTH · Medición y Talento Humano" width="108" height="60" className="-ml-1.5 h-[60px] w-auto" />
        </Enlace>
        <div className="flex items-center gap-1">
          <span className="hidden text-sm text-zinc-500 sm:inline">Hola, <span className="font-medium text-zinc-900">{session.name.split(' ')[0]}</span></span>
          {session.rol === 'admin' && (
            <Enlace href="/gestion/pedidos" className="btn-press flex items-center gap-2 rounded-full px-3.5 py-2 text-sm text-zinc-700 hover:bg-zinc-200">
              <Wallet className="size-4" aria-hidden /><span className="hidden sm:inline">Pagos</span><span className="sr-only sm:hidden">Pagos</span>
            </Enlace>
          )}
          {session.admin && (
            <Enlace href="/admin" className="btn-press flex items-center gap-2 rounded-full px-3.5 py-2 text-sm text-zinc-700 hover:bg-zinc-200">
              <LayoutDashboard className="size-4" aria-hidden /><span className="hidden sm:inline">Panel del profesor</span><span className="sm:hidden">Panel</span>
            </Enlace>
          )}
          <button aria-label="Cerrar sesión" title="Cerrar sesión" onClick={onLogout} className="btn-press grid size-9 place-items-center rounded-full text-zinc-500 hover:bg-zinc-200"><LogOut className="size-4" /></button>
        </div>
      </header>
      <ReminderBanner permission={permission} onEnable={pedir} />
      <main className="mt-6">{children}</main>
    </div>
  )
}
