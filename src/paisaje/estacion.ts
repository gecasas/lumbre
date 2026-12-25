/** Qué época del año es en el dibujo. Funciones puras: la fecha entra como parámetro. */
import { suerte } from './rejilla'

export const ESTACIONES = ['primavera', 'verano', 'otono', 'invierno'] as const
export type Estacion = (typeof ESTACIONES)[number]
export type Fiesta = 'navidad' | 'feria'
export const NOMBRE_EPOCA: Record<Estacion | Fiesta, string> = { primavera: 'Primavera', verano: 'Verano', otono: 'Otoño', invierno: 'Invierno', navidad: 'Navidad', feria: 'Feria' }

export interface Epoca {
  /** Cuánto hay de cada estación. Suman 1: solo se mezclan dos, y pocos días. */
  pesos: Readonly<Record<Estacion, number>>
  /** La que manda, para lo que no puede estar a medias. */
  principal: Estacion
  fiesta: Fiesta | null
}

/** El primer día de cada una, como mes y día. */
const COMIENZOS: readonly (readonly [Estacion, mes: number, dia: number])[] = [['primavera', 3, 20], ['verano', 6, 21], ['otono', 9, 22], ['invierno', 12, 21]]
/** El cambio dura el doble de esto: una semana antes y otra después. */
const DIAS_ANTES = 8
/** Las luces de Navidad, de finales de noviembre a Reyes; la feria de Málaga, en agosto. */
const FIESTAS: readonly (readonly [Fiesta, desde: number, hasta: number])[] = [['navidad', 1127, 1231], ['navidad', 101, 106], ['feria', 814, 822]]

const DIA = 86_400_000
const NADA = { primavera: 0, verano: 0, otono: 0, invierno: 0 }

export function epocaDe(fecha: Date): Epoca {
  // A mediodía: los cambios de hora no mueven ningún día.
  const hoy = Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate())
  const cambios = [-1, 0, 1].flatMap((n) => COMIENZOS.map(([estacion, mes, dia]) => ({ estacion, cuando: Date.UTC(fecha.getFullYear() + n, mes - 1, dia) })))
  const i = cambios.filter((c) => c.cuando <= hoy).length - 1
  const [actual, siguiente, anterior] = [cambios[i]!, cambios[i + 1]!, cambios[i - 1]!]
  const desde = (hoy - actual.cuando) / DIA
  const faltan = (siguiente.cuando - hoy) / DIA
  // De 0 a 1 entre una semana antes y una después; en el día justo, la mitad.
  const pesos: Record<Estacion, number> = { ...NADA }
  if (desde < DIAS_ANTES) {
    pesos[actual.estacion] = 0.5 + desde / DIAS_ANTES / 2
    pesos[anterior.estacion] = 1 - pesos[actual.estacion]
  } else if (faltan < DIAS_ANTES) {
    pesos[siguiente.estacion] = 0.5 - faltan / DIAS_ANTES / 2
    pesos[actual.estacion] = 1 - pesos[siguiente.estacion]
  } else pesos[actual.estacion] = 1
  const md = (fecha.getMonth() + 1) * 100 + fecha.getDate()
  return { pesos, principal: actual.estacion, fiesta: FIESTAS.find(([, a, b]) => md >= a && md <= b)?.[0] ?? null }
}

/** Una época entera, para el panel secreto. */
export function epocaForzada(cual: Estacion | Fiesta): Epoca {
  const principal: Estacion = cual === 'navidad' ? 'invierno' : cual === 'feria' ? 'verano' : cual
  return { pesos: { ...NADA, [principal]: 1 }, principal, fiesta: cual === 'navidad' || cual === 'feria' ? cual : null }
}

/** De qué estación es un punto: en los días de cambio, unos ya han cambiado y otros no. Siempre los mismos. */
export function estacionEn(e: Epoca, x: number, y: number): Estacion {
  let n = suerte(x + 0.5, y + 0.5)
  for (const cual of ESTACIONES) {
    n -= e.pesos[cual]
    if (n < 0) return cual
  }
  return e.principal
}

/** Cambia solo cuando hay algo distinto que dibujar. */
export const claveEpoca = (e: Epoca): string => ESTACIONES.map((x) => e.pesos[x].toFixed(2)).join() + (e.fiesta ?? '')

/** Escalones de nieve posada: de nada a todo. */
export const NIEVE_LLENA = 8
/** Cuántos fotogramas tarda en irse o volver un escalón. */
const [DERRITE, CUAJA, DEPRISA] = [36, 540, 14] as const
/**
 * Hasta dónde tiene que llegar la nieve. Es de adorno: en invierno está siempre, menos cuando llueve. Si nieva de
 * verdad, llena en cualquier época.
 */
export const nieveQueToca = (e: Epoca, cae: 'agua' | 'nieve' | undefined): number => (cae === 'agua' ? 0 : cae === 'nieve' ? NIEVE_LLENA : Math.round(e.pesos.invierno * (NIEVE_LLENA - 3)))
/** Un paso hacia lo que toca, si ya es hora. `deprisa`, cuando se está probando desde el panel. */
export function siguienteNieve(ahora: number, meta: number, tic: number, deprisa: boolean): number {
  if (ahora === meta) return ahora
  const cada = deprisa ? DEPRISA : ahora > meta ? DERRITE : CUAJA
  return tic % cada === 0 ? ahora + Math.sign(meta - ahora) : ahora
}
