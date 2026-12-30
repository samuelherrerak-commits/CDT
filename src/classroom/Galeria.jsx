import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const reducido = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Las láminas del día, una por pantalla: se desliza con el dedo, con las flechas o con el teclado. */
export default function Galeria({ imagenes }) {
  const ref = useRef(null)
  const [i, setI] = useState(0)
  const ir = (k) => {
    const el = ref.current
    if (el) el.scrollTo({ left: Math.max(0, Math.min(imagenes.length - 1, k)) * el.clientWidth, behavior: reducido() ? 'auto' : 'smooth' })
  }
  const alDeslizar = () => { const el = ref.current; if (el) setI(Math.round(el.scrollLeft / el.clientWidth)) }
  const tecla = (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); ir(i + 1) } else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(i - 1) } }
  return (
    <section aria-roledescription="carrusel" aria-label="Láminas del día" className="mx-auto w-full max-w-[440px]">
      <div className="relative">
        <div ref={ref} onScroll={alDeslizar} onKeyDown={tecla} tabIndex={0}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-[28px] border-[3px] border-[#1A1A1A] bg-[#FBF8F2] [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand [&::-webkit-scrollbar]:hidden">
          {imagenes.map((m, k) => (
            <img key={m.url} src={m.url} alt={m.alt || m.titulo} width="1080" height="1350" loading={k === 0 ? 'eager' : 'lazy'} decoding="async" draggable="false"
              aria-label={`${m.titulo}`} className="aspect-[4/5] w-full shrink-0 snap-center object-cover" />
          ))}
        </div>
        {imagenes.length > 1 && (<>
          <button type="button" onClick={() => ir(i - 1)} disabled={i === 0} aria-label="Lámina anterior"
            className="btn-press absolute left-2 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 shadow-md ring-1 ring-black/10 disabled:opacity-0 sm:grid"><ChevronLeft className="size-5" aria-hidden /></button>
          <button type="button" onClick={() => ir(i + 1)} disabled={i === imagenes.length - 1} aria-label="Lámina siguiente"
            className="btn-press absolute right-2 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 shadow-md ring-1 ring-black/10 disabled:opacity-0 sm:grid"><ChevronRight className="size-5" aria-hidden /></button>
        </>)}
      </div>
      {imagenes.length > 1 && (
        <div className="mt-3 flex items-center justify-between">
          <p className="tnum text-sm font-medium" aria-live="polite">Lámina {i + 1} de {imagenes.length}</p>
          <div className="flex gap-1.5" aria-hidden>{imagenes.map((m, k) => <span key={m.url} className={`h-1.5 rounded-full transition-all duration-200 ${k === i ? 'w-5 bg-current' : 'w-1.5 bg-current opacity-35'}`} />)}</div>
        </div>
      )}
    </section>
  )
}
