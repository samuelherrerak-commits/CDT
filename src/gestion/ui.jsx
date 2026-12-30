export const campo = 'w-full rounded-2xl bg-zinc-100 px-4 py-3 text-[16px] outline-none ring-1 ring-transparent transition-shadow placeholder:text-zinc-400 focus:bg-white focus:ring-brand'

export function Etiqueta({ texto, ayuda, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="text-sm font-medium text-zinc-700">{texto}</span>
      {children}
      {ayuda && <span className="mt-1.5 block text-[13px] text-zinc-500">{ayuda}</span>}
    </label>
  )
}

const FECHA = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' })
/** "24 dic". Una fecha ausente o rota da un guion en vez de tumbar la pantalla (Intl lanza error con fechas inválidas). */
export function fechaCorta(valor) {
  const d = new Date(valor)
  return valor && !Number.isNaN(d.getTime()) ? FECHA.format(d) : '—'
}

export function Cargando({ error }) {
  if (error) return <p role="alert" className="mt-6 text-sm text-brand-deep">{error}</p>
  return <p className="mt-6 text-sm text-zinc-500">Cargando…</p>
}

/** Tarjeta con una cifra grande, para el resumen. */
export function Cifra({ valor, texto, aviso }) {
  return (
    <div className="tarjeta-sm p-5">
      <p className={`tnum text-3xl font-medium ${aviso ? 'text-brand-deep' : ''}`} style={{ fontFamily: 'var(--font-display)' }}>{valor}</p>
      <p className="mt-1 text-[14px] text-zinc-600">{texto}</p>
    </div>
  )
}
