import type { Tiempo } from '../paisaje/escena'

/** Lo que fuerza el panel de desarrollo. En la app normal se queda siempre vacío. */
export interface Simulacion {
  /** Minutos desde medianoche. */
  minutos: number | null
  /** AAAA-MM-DD. */
  fecha: string | null
  tiempo: Tiempo | null
}

let valor: Simulacion = { minutos: null, fecha: null, tiempo: null }
const oyentes = new Set<() => void>()

export const leerSimulacion = (): Simulacion => valor
export function simular(cambio: Partial<Simulacion>): void {
  valor = { ...valor, ...cambio }
  oyentes.forEach((f) => f())
}
export function alSimular(f: () => void): () => void {
  oyentes.add(f)
  return () => oyentes.delete(f)
}

export function aplicar(real: Date, s: Simulacion): Date {
  const d = new Date(real)
  if (s.fecha) {
    const [a, m, dia] = s.fecha.split('-').map(Number)
    d.setFullYear(a!, m! - 1, dia)
  }
  if (s.minutos !== null) d.setHours(Math.floor(s.minutos / 60), s.minutos % 60, 0, 0)
  return d
}
