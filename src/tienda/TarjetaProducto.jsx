import { ArrowUpRight } from 'lucide-react'
import { Enlace } from '../lib/router'
import { precio } from '../lib/dinero'
import Portada from './Portada'

/** Tarjeta del catálogo (landing e inicio). */
export default function TarjetaProducto({ producto: p, etiqueta }) {
  return (
    <Enlace href={`/p/${p.slug}`} className="btn-press group flex flex-col gap-4">
      <div className="aspect-[4/3] overflow-hidden rounded-3xl transition-transform duration-300 ease-out-strong group-hover:-translate-y-1"><Portada producto={p} /></div>
      <div className="flex items-start justify-between gap-4 px-1">
        <div className="min-w-0">
          <p className="text-xl font-medium leading-snug" style={{ fontFamily: 'var(--font-display)' }}>{p.titulo}</p>
          {p.resumen && <p className="mt-1 text-[15px] leading-relaxed text-zinc-600 text-pretty">{p.resumen}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="tnum rounded-full bg-zinc-200 px-3 py-1 text-sm font-medium">{etiqueta || precio(p.precio_centavos, p.moneda)}</span>
          <ArrowUpRight className="size-5 text-zinc-400 transition-colors group-hover:text-brand-deep" aria-hidden />
        </div>
      </div>
    </Enlace>
  )
}
