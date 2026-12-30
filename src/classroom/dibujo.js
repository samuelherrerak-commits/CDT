import { useEffect, useState } from 'react'
import { DIBUJOS } from './tema'

// Los dibujos (Open Doodles, dominio público) se cargan de uno en uno, solo el del día que se abre.
const cargadores = import.meta.glob('./doodles/*.svg', { query: '?raw', import: 'default' })
const COLOR_BASE = '#FF5678' // el color de la ropa en los archivos originales
const cache = new Map()

/** Dirección (data:) del dibujo con la ropa del color indicado. null si no existe. */
export async function dibujoUrl(nombre, ropa) {
  if (!Object.hasOwn(DIBUJOS, nombre)) return null
  const clave = `${nombre}|${ropa}`
  if (cache.has(clave)) return cache.get(clave)
  const cargar = cargadores[`./doodles/${nombre}.svg`]
  if (!cargar) return null
  const svg = (await cargar()).replaceAll(COLOR_BASE, ropa)
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  cache.set(clave, url)
  return url
}

/** El dibujo listo para un <img>; mientras carga devuelve null (el círculo de fondo ya está). */
export function useDibujo(nombre, ropa) {
  const [url, setUrl] = useState(() => cache.get(`${nombre}|${ropa}`) ?? null)
  useEffect(() => {
    let vivo = true
    setUrl(cache.get(`${nombre}|${ropa}`) ?? null)
    dibujoUrl(nombre, ropa).then((u) => vivo && setUrl(u)).catch(() => vivo && setUrl(null))
    return () => { vivo = false }
  }, [nombre, ropa])
  return url
}
