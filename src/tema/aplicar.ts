import { useLayoutEffect } from 'react'
import { temaDe } from './temas'

/** Copia para el arranque: la lee `public/tema.js` antes de pintar nada. El ajuste de verdad está en la base de datos. */
const CLAVE_ARRANQUE = 'lumbre.tema'

/** Pone los colores y el estilo en la página entera. Con los datos sin leer no toca nada: ya está lo del arranque. */
export function useTema(listo: boolean, ajustes: ReadonlyMap<string, string>): void {
  const { colores, estilo } = temaDe(ajustes)
  useLayoutEffect(() => {
    if (!listo) return
    const raiz = document.documentElement
    raiz.dataset.colores = colores
    raiz.dataset.estilo = estilo
    const fondo = getComputedStyle(raiz).getPropertyValue('--fondo').trim()
    raiz.style.background = ''
    try {
      localStorage.setItem(CLAVE_ARRANQUE, [colores, estilo, fondo].join('|'))
    } catch {
      // Sin almacén, el primer instante sale con los colores de siempre. No se pierde nada.
    }
  }, [listo, colores, estilo])
}
