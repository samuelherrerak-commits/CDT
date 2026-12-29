import { Enlace } from '../lib/router'
import Manchas from '../components/Manchas'

/** Marco de las páginas públicas que no son la landing (p. ej. la página de un producto sin sesión). */
export default function MarcoPublico({ children }) {
  return (
    <div className="mx-auto min-h-dvh max-w-6xl px-5 pb-20 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-8">
      <Manchas />
      <header className="flex items-center justify-between">
        <Enlace href="/" aria-label="MTH: inicio"><img src="/logo-mth.png" alt="MTH · Medición y Talento Humano" width="108" height="60" className="-ml-1.5 h-[56px] w-auto" /></Enlace>
        <Enlace href="/entrar" className="btn-borde btn-chico">Entrar</Enlace>
      </header>
      <main className="mt-8">{children}</main>
    </div>
  )
}
