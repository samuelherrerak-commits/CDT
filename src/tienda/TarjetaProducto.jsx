import { ArrowUpRight } from 'lucide-react'
import { Enlace } from '../lib/router'
import { precio } from '../lib/dinero'
import Portada from './Portada'

/** Tarjeta del catálogo (landing e inicio). */
export default function TarjetaProducto({ producto: p, etiqueta }) {
  return (
    <Enlace href={`/p/${p.slug}`} className="tarjeta btn-press group flex h-full flex-col p-3 pb-5 transition-transform duration-300 ease-out-strong hover:-translate-y-1">
      <div className="aspect-[16/10] overflow-hidden rounded-[20px]"><Portada producto={p} /></div>
      <div className="flex flex-1 flex-col px-2 pt-4">
        <p className="text-xl font-medium leading-snug" style={{ fontFamily: 'var(--font-display)' }}>{p.titulo}</p>
        {p.resumen && <p className="mt-1 text-[14.5px] leading-relaxed text-zinc-600 text-pretty">{p.resumen}</p>}
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="flex items-center gap-3">
            <span className="tnum rounded-full bg-brand-tint px-3.5 py-1.5 text-sm font-semibold text-brand-deep">{etiqueta || precio(p.precio_centavos, p.moneda)}</span>
            {p.duracion_dias > 0 && <span className="tnum text-sm text-zinc-500">{p.duracion_dias} días</span>}
          </span>
          <ArrowUpRight className="size-5 text-zinc-400 transition-colors group-hover:text-brand-deep" aria-hidden />
        </div>
      </div>
    </Enlace>
  )
}
