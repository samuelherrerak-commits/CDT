const FONDOS = {
  brand: 'bg-brand-deep text-white',
  teal: 'bg-teal text-white',
  ochre: 'bg-ochre text-zinc-900',
  dusk: 'bg-dusk text-white',
  ink: 'bg-zinc-900 text-zinc-100',
}
export const ETIQUETA = { reto: 'Reto', curso: 'Curso', taller: 'Taller', ejercicio: 'Ejercicio' }

/** Portada del producto: la foto si hay; si no, un bloque tipográfico con el color del producto. */
export default function Portada({ producto, className = '', grande = false }) {
  if (producto.portada_url) {
    return <img src={producto.portada_url} alt="" loading="lazy" className={`h-full w-full rounded-3xl object-cover ${className}`} />
  }
  return (
    <div className={`flex h-full flex-col justify-between rounded-3xl p-6 sm:p-7 ${FONDOS[producto.color] || FONDOS.brand} ${className}`}>
      <span className="w-fit rounded-full border border-current/30 px-3 py-1 text-xs font-medium uppercase tracking-wider opacity-90">{ETIQUETA[producto.tipo] || 'Producto'}</span>
      <p className={`text-balance font-medium leading-[0.98] tracking-tight ${grande ? 'text-5xl sm:text-6xl' : 'text-3xl sm:text-4xl'}`} style={{ fontFamily: 'var(--font-display)' }}>{producto.titulo}</p>
    </div>
  )
}
