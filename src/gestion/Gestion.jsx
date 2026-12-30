import { LayoutGrid, Hammer, Megaphone, Package, Users, Wallet } from 'lucide-react'
import { Enlace } from '../lib/router'
import Productos from '../tienda/Productos'
import Pedidos from '../tienda/Pedidos'
import Resumen from './Resumen'
import Constructor from './Constructor'
import Participantes from './Participantes'
import Anuncios from './Anuncios'

const SECCIONES = [
  { id: 'resumen', ruta: '/gestion', texto: 'Resumen', Icono: LayoutGrid },
  { id: 'constructor', ruta: '/gestion/constructor', texto: 'Constructor', Icono: Hammer },
  { id: 'participantes', ruta: '/gestion/participantes', texto: 'Participantes', Icono: Users },
  { id: 'anuncios', ruta: '/gestion/anuncios', texto: 'Anuncios', Icono: Megaphone },
  { id: 'retos', ruta: '/gestion/retos', texto: 'Catálogo', Icono: Package, soloAdmin: true },
  { id: 'pedidos', ruta: '/gestion/pedidos', texto: 'Pagos', Icono: Wallet, soloAdmin: true },
]

/** Panel de gestión de MTH: el administrador gestiona todo; el profesor, solo sus retos (lo hace cumplir la base de datos). */
export default function Gestion({ ruta, session }) {
  const [, , seccion = 'resumen', slug] = ruta.split('/')
  const esAdmin = session.rol === 'admin'
  const visibles = SECCIONES.filter((s) => !s.soloAdmin || esAdmin)
  const actual = visibles.find((s) => s.id === seccion)

  let vista
  if (!actual) vista = <p className="text-sm text-zinc-600">Esta sección no existe o es solo para administradores.</p>
  else if (seccion === 'resumen') vista = <Resumen session={session} />
  else if (seccion === 'constructor') vista = <Constructor slug={slug} />
  else if (seccion === 'participantes') vista = <Participantes slug={slug} />
  else if (seccion === 'anuncios') vista = <Anuncios />
  else if (seccion === 'retos') vista = <Productos />
  else vista = <Pedidos />

  return (
    <div>
      <nav aria-label="Secciones de gestión" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-2">
        {visibles.map(({ id, ruta: r, texto, Icono }) => (
          <Enlace key={id} href={r} aria-current={id === seccion ? 'page' : undefined}
            className={`btn-press flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-[15px] ${id === seccion ? 'bg-brand-deep font-medium text-white' : 'bg-white text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-100'}`}>
            <Icono className="size-4" aria-hidden />{texto}
          </Enlace>
        ))}
      </nav>
      <div className="mt-6">{vista}</div>
    </div>
  )
}
