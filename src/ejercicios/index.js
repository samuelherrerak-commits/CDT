import { lazy } from 'react'

/**
 * Ejercicios integrados en la app. Para agregar uno nuevo:
 *   1. Crea su pantalla en src/ejercicios/<id>/ y regístrala aquí con el mismo id.
 *   2. En el panel del profesor (Ejercicios) crea el ejercicio con ese id y publícalo.
 * Los ejercicios que viven en otro sitio no necesitan nada de esto: se crean en el panel con un enlace externo.
 */
export const PANTALLAS = {
  contabilidad: lazy(() => import('./contabilidad/Contabilidad')),
}
