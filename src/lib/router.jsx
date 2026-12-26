import { useEffect, useState } from 'react'

/** Enrutador mínimo (sin dependencias): rutas con History API; Render reescribe /* a index.html. */
export function navegar(ruta, reemplazar = false) {
  history[reemplazar ? 'replaceState' : 'pushState'](null, '', ruta)
  window.dispatchEvent(new Event('ruta'))
  window.scrollTo(0, 0)
}

export function useRuta() {
  const [ruta, setRuta] = useState(() => location.pathname)
  useEffect(() => {
    const f = () => setRuta(location.pathname)
    window.addEventListener('popstate', f)
    window.addEventListener('ruta', f)
    return () => { window.removeEventListener('popstate', f); window.removeEventListener('ruta', f) }
  }, [])
  return ruta
}

/** Enlace interno: navega sin recargar, pero conserva clic con Ctrl/⌘ y "abrir en pestaña nueva". */
export function Enlace({ href, children, onClick, ...p }) {
  return (
    <a href={href} {...p} onClick={(e) => {
      onClick?.(e)
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      navegar(href)
    }}>{children}</a>
  )
}
