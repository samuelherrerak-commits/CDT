import { useState } from 'react'
import Login from './Login'
import Shell from './Shell'
import { clearSession, getSession } from '../lib/api'

/**
 * La contabilidad del tiempo y su panel todavía guardan los datos en Google Sheets, con su propio inicio de sesión.
 * Esta puerta pide ese acceso solo cuando hace falta y entrega la sesión heredada a lo que está dentro.
 * `hijos(sesionHeredada, salirDelSistemaAnterior)` devuelve lo que se muestra una vez dentro.
 */
export default function PuertaContabilidad({ session, onLogout, ancho, hijos }) {
  const [heredada, setHeredada] = useState(getSession)
  const salir = () => { clearSession(); setHeredada(null) }
  if (heredada) return hijos(heredada, salir, setHeredada)
  return <Shell session={session} onLogout={onLogout} ancho={ancho || 'max-w-xl'}><Login embebido onLogin={setHeredada} /></Shell>
}
