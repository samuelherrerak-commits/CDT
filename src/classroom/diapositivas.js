// Cómo se arma la presentación de un día (puro, sin React): qué pantallas hay y en cuál se empieza.
import { esOpcional, pasoHecho, vacio } from './reglas.js'

// Solo se muestran archivos propios (ruta del sitio) o https; nunca esquemas raros ni rutas de otro dominio con //.
export const urlSegura = (u) => typeof u === 'string' && (/^\/(?!\/)/.test(u) || /^https:\/\//.test(u))

/** Medios del día separados por clase. Los que no tienen dirección segura no se muestran como archivo. */
export function clasificarMedios(medios = []) {
  const imagenes = medios.filter((m) => m.tipo === 'imagen' && urlSegura(m.url))
  const audios = medios.filter((m) => m.tipo === 'audio' && urlSegura(m.url))
  const otros = medios.filter((m) => !imagenes.includes(m) && !audios.includes(m))
  return { imagenes, audios, otros }
}

/** portada → para empezar (el mensaje del día) → material (láminas y audios) → un paso por pantalla. */
export function armarDiapositivas(actividad) {
  const { imagenes, audios, otros } = clasificarMedios(actividad.medios)
  const hayMaterial = imagenes.length + audios.length + otros.length > 0
  return [
    { k: 'portada' },
    ...((actividad.consigna || '').trim() ? [{ k: 'inicio' }] : []),
    ...(hayMaterial ? [{ k: 'material' }] : []),
    ...(actividad.pasos || []).map((_, i) => ({ k: 'paso', i })),
  ]
}

const sinEscribir = (pasos, resp) => pasos.every((p, i) => JSON.stringify(resp[i]) === JSON.stringify(vacio(p)))

/** En qué pantalla se abre: al empezar, la portada; si ya había avance, el primer paso pendiente; al revisar un día terminado, el primer paso. */
export function pantallaInicial(diapositivas, pasos, resp, terminada) {
  const primero = diapositivas.findIndex((d) => d.k === 'paso')
  if (primero < 0) return 0
  if (terminada) return primero
  if (sinEscribir(pasos, resp)) return 0
  const pendiente = pasos.findIndex((p, i) => !esOpcional(p) && !pasoHecho(p, resp[i]))
  return pendiente < 0 ? diapositivas.length - 1 : diapositivas.findIndex((d) => d.k === 'paso' && d.i === pendiente)
}

/** ¿Se puede pasar a la siguiente pantalla? Solo los pasos obligatorios sin terminar lo impiden. */
export function puedeAvanzar(diapositiva, pasos, resp) {
  if (diapositiva.k !== 'paso') return true
  const p = pasos[diapositiva.i]
  return esOpcional(p) || pasoHecho(p, resp[diapositiva.i])
}
