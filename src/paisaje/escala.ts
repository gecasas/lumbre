import { factorDeEscala } from './motor'

let factor = 3
const oyentes = new Set<() => void>()

/** Publica en `--px` lo que mide un píxel del paisaje, para que los fuegos usen el mismo. */
export function seguirEscala(): void {
  const medir = () => {
    const densidad = window.devicePixelRatio || 1
    factor = factorDeEscala(densidad, innerWidth)
    document.documentElement.style.setProperty('--px', `${factor / densidad}px`)
    for (const avisar of oyentes) avisar()
  }
  medir()
  addEventListener('resize', medir)
}

/** Píxeles de pantalla por cada píxel del dibujo. */
export const leerFactor = (): number => factor
export function alEscalar(avisar: () => void): () => void {
  oyentes.add(avisar)
  return () => oyentes.delete(avisar)
}
