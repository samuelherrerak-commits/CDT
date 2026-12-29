const FONDOS = {
  brand: { background: 'linear-gradient(140deg,#E8471F,#C5360F)', color: '#fff' },
  teal: { background: 'linear-gradient(140deg,#3F7F86,#2C5E64)', color: '#fff' },
  ochre: { background: 'linear-gradient(140deg,#E3B04F,#C98F2B)', color: '#1A1A1A' },
  dusk: { background: 'linear-gradient(140deg,#5F6B8A,#434E6B)', color: '#fff' },
  ink: { background: 'linear-gradient(140deg,#3A3631,#1A1A1A)', color: '#F6F1E8' },
}
export const ETIQUETA = { reto: 'Reto', curso: 'Curso', taller: 'Taller', ejercicio: 'Ejercicio' }

/** Portada del producto: la foto si hay; si no, un bloque tipográfico con el color del producto. */
export default function Portada({ producto, className = '', grande = false }) {
  if (producto.portada_url) {
    return <img src={producto.portada_url} alt="" loading="lazy" className={`h-full w-full rounded-[20px] object-cover ${className}`} />
  }
  return (
    <div className={`flex h-full flex-col justify-between rounded-[20px] p-5 sm:p-6 ${className}`} style={FONDOS[producto.color] || FONDOS.brand}>
      <span className="w-fit rounded-full bg-white/25 px-3 py-1 text-xs font-semibold backdrop-blur-[2px]" style={{ color: 'inherit' }}>{ETIQUETA[producto.tipo] || 'Producto'}</span>
      <p className={`text-balance font-medium leading-[1.02] tracking-tight ${grande ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-[27px]'}`} style={{ fontFamily: 'var(--font-display)' }}>{producto.titulo}</p>
    </div>
  )
}
