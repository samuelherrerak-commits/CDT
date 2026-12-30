// El aspecto de cada día: un color plano y un dibujo, la misma identidad que las láminas del reto.
// Puro (sin React ni Vite) para poder probarlo con Node. El cargador de los dibujos está en dibujo.js.

export const TINTA = '#1A1A1A'
export const CREMA = '#FBF8F2'
const AMARILLO = '#FFD84A'

/** bg: fondo · fg: texto grande sobre el fondo · blob: círculo detrás del dibujo · ropa: color de la ropa del personaje · hl: marcador. */
export const PALETA = {
  naranja: { nombre: 'Naranja', bg: '#E8471F', fg: '#FFF6EA', blob: '#F6D2BF', ropa: '#E8471F', hl: AMARILLO, hlTinta: TINTA },
  indigo: { nombre: 'Índigo', bg: '#2F3A8F', fg: '#F6F0E4', blob: '#D5D9F2', ropa: '#2F3A8F', hl: AMARILLO, hlTinta: TINTA },
  azul: { nombre: 'Verde azulado', bg: '#2F7378', fg: '#FFFBF3', blob: '#CBE3E1', ropa: '#2F7378', hl: AMARILLO, hlTinta: TINTA },
  amarillo: { nombre: 'Amarillo', bg: '#F2B63D', fg: TINTA, blob: '#FBE3A6', ropa: '#E8471F', hl: '#FFFFFF', hlTinta: TINTA },
  verde: { nombre: 'Verde', bg: '#356B4F', fg: '#FFFBF3', blob: '#CFE5D6', ropa: '#356B4F', hl: AMARILLO, hlTinta: TINTA },
}
export const COLORES = Object.keys(PALETA)

/** Nombre del archivo → cómo se le llama en el constructor. */
export const DIBUJOS = {
  chilling: 'Relajado', clumsy: 'Distraído', coffee: 'Con un café', dancing: 'Bailando', doggie: 'Con un perrito', float: 'Flotando',
  groovy: 'Con ritmo', icecream: 'Con un helado', jumping: 'Saltando', levitate: 'Levitando', loving: 'Con cariño', meditating: 'Meditando',
  petting: 'Acariciando', plant: 'Con una planta', readingside: 'Leyendo', running: 'Corriendo', selfie: 'Con un selfie', sitting: 'Sentado',
  sittingreading: 'Leyendo sentado', strolling: 'Paseando', swinging: 'Columpiándose', unboxing: 'Abriendo una caja',
}
export const NOMBRES_DIBUJO = Object.keys(DIBUJOS)

/** Tema de un día. Si no tiene (o trae algo desconocido), se elige uno por el número del día para que nunca se vea vacío. */
export function temaDe(actividad) {
  const t = actividad?.tema && typeof actividad.tema === 'object' ? actividad.tema : {}
  const n = Math.max(1, Number(actividad?.dia) || 1)
  const color = Object.hasOwn(PALETA, t.color) ? t.color : COLORES[(n - 1) % COLORES.length]
  const dibujo = Object.hasOwn(DIBUJOS, t.dibujo) ? t.dibujo : NOMBRES_DIBUJO[(n - 1) % NOMBRES_DIBUJO.length]
  const momento = typeof t.momento === 'string' ? t.momento.trim().slice(0, 40) : ''
  return { color, dibujo, momento, ...PALETA[color] }
}

/** Para guardar: solo valores conocidos. Devuelve { tema } o { error }. */
export function validarTema(t = {}) {
  const color = (t.color || '').trim(), dibujo = (t.dibujo || '').trim(), momento = (t.momento || '').trim()
  if (color && !Object.hasOwn(PALETA, color)) return { error: 'El color del día no es válido.' }
  if (dibujo && !Object.hasOwn(DIBUJOS, dibujo)) return { error: 'El dibujo del día no es válido.' }
  if (momento.length > 40) return { error: 'La etiqueta del día admite hasta 40 caracteres.' }
  return { tema: { ...(color && { color }), ...(dibujo && { dibujo }), ...(momento && { momento }) } }
}

/** Una frase con la última palabra aparte, para marcarla (como en las láminas). */
export function partirTitulo(titulo) {
  const t = (titulo || '').trim()
  const i = t.lastIndexOf(' ')
  return i < 0 ? { resto: '', ultima: t } : { resto: t.slice(0, i), ultima: t.slice(i + 1) }
}
