/** Manchas de color suaves detrás del contenido (decorativas). Fijas, sin filtros costosos. */
const m = (c) => ({ background: `radial-gradient(closest-side, ${c}, transparent)` })
export default function Manchas() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <i className="absolute -right-[16vw] -top-[14vw] block size-[62vw] max-h-[900px] max-w-[900px] rounded-full opacity-80" style={m('#F6E2D7')} />
      <i className="absolute -left-[16vw] top-[46vh] block size-[46vw] max-h-[700px] max-w-[700px] rounded-full opacity-70" style={m('#F3E3BD')} />
      <i className="absolute -right-[12vw] top-[96vh] block size-[50vw] max-h-[760px] max-w-[760px] rounded-full opacity-60" style={m('#CFE2E3')} />
    </div>
  )
}
