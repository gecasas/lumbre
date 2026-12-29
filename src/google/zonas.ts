/** Horas de pared y zonas horarias. Lo de dentro son milisegundos: los de una hora de pared, como si fuera UTC. */
const MINUTO = 60_000
const DIA = 86_400_000

/** Cuánto va por delante de UTC una zona en un instante. */
export type Desfase = (instante: number) => number

const FORMATOS = new Map<string, Desfase | null>()

/** La de una zona con nombre («Europe/Madrid»), con los cambios de hora que conoce el sistema. `null` si no existe. */
export function desfaseDe(zona: string): Desfase | null {
  const guardado = FORMATOS.get(zona)
  if (guardado !== undefined) return guardado
  let formato: Intl.DateTimeFormat
  try {
    formato = new Intl.DateTimeFormat('en-US', { timeZone: zona, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', era: 'short' })
  } catch {
    FORMATOS.set(zona, null)
    return null
  }
  const calcular = (instante: number): number => {
    const p: Record<string, string> = {}
    for (const { type, value } of formato.formatToParts(instante)) p[type] = value
    const pared = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second))
    return p.era === 'BC' ? 0 : pared - Math.floor(instante / 1000) * 1000
  }
  // Los cambios caen siempre en un cuarto de hora justo. Preguntar una vez por cuarto ahorra casi todo el trabajo.
  const sabidos = new Map<number, number>()
  const desfase = (instante: number): number => {
    const cuarto = Math.floor(instante / (15 * MINUTO))
    let d = sabidos.get(cuarto)
    if (d === undefined) sabidos.set(cuarto, (d = calcular(cuarto * 15 * MINUTO)))
    return d
  }
  FORMATOS.set(zona, desfase)
  return desfase
}

/**
 * En qué instante marca esa hora el reloj de la zona. La que no existe, al adelantar el reloj, pasa a la siguiente; de
 * la que se repite, al atrasarlo, vale la primera. Es lo que manda el estándar.
 */
export function aInstante(pared: number, desfase: Desfase): number {
  const antes = desfase(pared - DIA)
  const despues = desfase(pared + DIA)
  if (antes === despues || desfase(pared - antes) === antes) return pared - antes
  return desfase(pared - despues) === despues ? pared - despues : pared - antes
}
