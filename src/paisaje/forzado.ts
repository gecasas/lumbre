import type { Tiempo } from './escena'
import type { Estacion, Fiesta } from './estacion'

/**
 * Lo que fuerza el panel secreto. Solo cambia el dibujo: no pasa por el reloj de la app ni por los
 * datos. Vive en la memoria, así que al cerrar la app desaparece.
 */
export interface Forzado {
  /** Minutos desde medianoche. */
  minutos: number | null
  tiempo: Tiempo | null
  epoca: Estacion | Fiesta | null
  /** Grados del letrero. */
  grados: number | null
  /** `vez` cambia para poder lanzar la misma dos veces seguidas. */
  sorpresa: { id: string; vez: number; forma?: number | undefined } | null
}
const NADA: Forzado = { minutos: null, tiempo: null, epoca: null, grados: null, sorpresa: null }

let valor = NADA
const oyentes = new Set<() => void>()

export const leerForzado = (): Forzado => valor
export function forzar(cambio: Partial<Forzado>): void {
  valor = { ...valor, ...cambio }
  oyentes.forEach((f) => f())
}
export const volverALaRealidad = (): void => forzar(NADA)
export const lanzar = (id: string, forma?: number): void => forzar({ sorpresa: { id, forma, vez: (valor.sorpresa?.vez ?? 0) + 1 } })
export const hayForzado = (f: Forzado): boolean => f.minutos !== null || f.tiempo !== null || f.epoca !== null || f.grados !== null || f.sorpresa !== null
export function alForzar(f: () => void): () => void {
  oyentes.add(f)
  return () => oyentes.delete(f)
}

/** La hora del dibujo: la forzada, en el día de verdad. */
export function horaDelDibujo(ahora: Date, f: Forzado): Date {
  if (f.minutos === null) return ahora
  const d = new Date(ahora)
  d.setHours(Math.floor(f.minutos / 60), f.minutos % 60, 0, 0)
  return d
}
