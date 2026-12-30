import { LayoutDashboard, LogOut, Package, Wallet } from 'lucide-react'
import { Enlace } from '../lib/router'
import { usePermisoAvisos } from '../hooks/usePermisoAvisos'
import ReminderBanner from './ReminderBanner'
import Manchas from './Manchas'
import { NOMBRE } from '../marca'

/** Marco común de todas las pantallas del centro: logo, persona, panel (si es admin), salir y activar avisos. */
export default function Shell({ session, onLogout, children, ancho = 'max-w-5xl' }) {
  const { permission, pedir } = usePermisoAvisos()
  return (
    <div className={`mx-auto min-h-dvh ${ancho} px-5 pb-16 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-8`}>
      <Manchas />
      <header className="flex items-center justify-between">
        <Enlace href="/" aria-label={`${NOMBRE}: inicio`}>
          <img src="/logo-mth.png" alt="MTH · Medición y Talento Humano" width="108" height="60" className="-ml-1.5 h-[56px] w-auto" />
        </Enlace>
        <div className="flex items-center gap-1">
          <span className="mr-1 hidden items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3.5 text-sm shadow-[0_0_0_1px_rgba(26,26,26,.07)] sm:flex"><span aria-hidden className="grid size-7 place-items-center rounded-full bg-brand-tint text-xs font-semibold text-brand-deep">{(session.name || '?').trim().slice(0, 1).toUpperCase()}</span><span className="text-zinc-500">Hola, <span className="font-medium text-zinc-900">{session.name.split(' ')[0]}</span></span></span>
          {session.rol === 'admin' && (
            <Enlace href="/gestion/productos" className="btn-press flex items-center gap-2 rounded-full px-3.5 py-2 text-sm text-zinc-700 hover:bg-white">
              <Package className="size-4" aria-hidden /><span className="hidden sm:inline">Productos</span><span className="sr-only sm:hidden">Productos</span>
            </Enlace>
          )}
          {session.rol === 'admin' && (
            <Enlace href="/gestion/pedidos" className="btn-press flex items-center gap-2 rounded-full px-3.5 py-2 text-sm text-zinc-700 hover:bg-white">
              <Wallet className="size-4" aria-hidden /><span className="hidden sm:inline">Pagos</span><span className="sr-only sm:hidden">Pagos</span>
            </Enlace>
          )}
          {session.admin && (
            <Enlace href="/admin" className="btn-press flex items-center gap-2 rounded-full px-3.5 py-2 text-sm text-zinc-700 hover:bg-white">
              <LayoutDashboard className="size-4" aria-hidden /><span className="hidden sm:inline">Panel del profesor</span><span className="sm:hidden">Panel</span>
            </Enlace>
          )}
          <button aria-label="Cerrar sesión" title="Cerrar sesión" onClick={onLogout} className="btn-press grid size-9 place-items-center rounded-full text-zinc-500 hover:bg-white"><LogOut className="size-4" /></button>
        </div>
      </header>
      <ReminderBanner permission={permission} onEnable={pedir} />
      <main className="mt-6">{children}</main>
    </div>
  )
}
