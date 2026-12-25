/**
 * Qué es frío y qué es calor en cada sitio, y qué aspecto tiene. Todo lo que se puede ajustar está aquí.
 * Funciones puras: ni red ni datos.
 */
import type { Lugar } from '../paisaje/astros'
import { hex, mezclar, type Rgb } from '../paisaje/rejilla'
import type { Ciudad } from './ciudad'

/** Hasta qué grados, incluidos, llega cada tramo. Desde el último empieza «mucho calor». */
export interface Tramos {
  muchoFrio: number
  fresco: number
  templado: number
  calor: number
}
export const TRAMOS_MALAGA: Tramos = { muchoFrio: 8, fresco: 15, templado: 24, calor: 32 }

/**
 * Qué parte de los días y noches del año queda por debajo de cada límite. Salen de aplicar los tramos de Málaga a sus
 * temperaturas de 2021 a 2025: así, 0 °C en Tromsø son tan normales como 16 °C en Málaga.
 */
const PARTES = [0.007, 0.3, 0.76, 0.99] as const
/** Donde siempre hace lo mismo, los tramos no pueden quedar pegados. */
const HUECO = 3
const ANOS = 5

export const NOMBRE_TRAMO = { muchoFrio: 'mucho frío', fresco: 'fresco', templado: 'templado', calor: 'calor', muchoCalor: 'mucho calor' } as const
export type Tramo = keyof typeof NOMBRE_TRAMO

export const tramoDe = (grados: number, t: Tramos): Tramo =>
  grados <= t.muchoFrio ? 'muchoFrio' : grados <= t.fresco ? 'fresco' : grados <= t.templado ? 'templado' : grados <= t.calor ? 'calor' : 'muchoCalor'

/** El número va siempre sobre este fondo, con cualquier paleta y cualquier cielo. */
export const FONDO_GRADOS = '#0e1122'
const COLOR = { hielo: '#eefaff', celeste: '#bfe9ff', azul: '#7fb8f5', neutro: '#f4ead6', naranja: '#ffae4d', rojo: '#ff7350', brasa: '#ff5a45' }

export interface Aspecto {
  tramo: Tramo
  color: Rgb
  /** Cuánta escarcha, de 0 a 1. Solo con mucho frío. */
  escarcha: number
  /** Cuánto aprieta, de 0 a 1. Solo con mucho calor. */
  sofoco: number
}

const entre = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))

/** Los colores pasan de uno a otro grado a grado: dos temperaturas seguidas nunca se ven muy distintas. */
export function aspecto(grados: number, t: Tramos): Aspecto {
  const paradas: [number, string][] = [
    [t.muchoFrio - 6, COLOR.hielo], [t.muchoFrio, COLOR.celeste], [(t.muchoFrio + t.fresco + 1) / 2, COLOR.azul], [t.fresco, COLOR.azul],
    [Math.min(t.fresco + 3, (t.fresco + t.templado) / 2), COLOR.neutro], [Math.max(t.templado - 2, (t.fresco + t.templado) / 2), COLOR.neutro],
    [(t.templado + t.calor + 1) / 2, COLOR.naranja], [t.calor, COLOR.naranja], [t.calor + 2, COLOR.rojo], [t.calor + 7, COLOR.brasa],
  ]
  let color = hex(grados <= paradas[0]![0] ? paradas[0]![1] : paradas.at(-1)![1])
  for (let i = 1; i < paradas.length; i++) {
    const [a, b] = [paradas[i - 1]!, paradas[i]!]
    if (grados < a[0] || grados > b[0] || b[0] === a[0]) continue
    color = mezclar(hex(a[1]), hex(b[1]), (grados - a[0]) / (b[0] - a[0]))
    break
  }
  const tramo = tramoDe(grados, t)
  return {
    tramo, color,
    escarcha: tramo === 'muchoFrio' ? entre(0.35 + (t.muchoFrio - grados) * 0.08, 0.35, 1) : 0,
    sofoco: tramo === 'muchoCalor' ? entre(0.35 + (grados - t.calor - 1) * 0.1, 0.35, 1) : 0,
  }
}

const PREFIJO = 'tramos.'
/** Una por ciudad: al volver a una ya vista no se pregunta otra vez. */
export const claveTramos = (l: Lugar): string => `${PREFIJO}${l.latitud.toFixed(2)},${l.longitud.toFixed(2)}`
export const escribirTramos = (t: Tramos): string => [t.muchoFrio, t.fresco, t.templado, t.calor].join('|')
export function leerTramos(texto: string | undefined): Tramos | null {
  const n = (texto ?? '').split('|').map((x) => (x.trim() ? Number(x) : NaN))
  if (n.length !== 4 || n.some((x, i) => !Number.isFinite(x) || (i > 0 && x <= n[i - 1]!))) return null
  return { muchoFrio: n[0]!, fresco: n[1]!, templado: n[2]!, calor: n[3]! }
}

/** Los de Málaga no se calculan: son la referencia. */
export const esMalaga = (c: Ciudad, malaga: Lugar): boolean => Math.abs(c.latitud - malaga.latitud) < 0.02 && Math.abs(c.longitud - malaga.longitud) < 0.02

/** Los cinco últimos años enteros. */
export const direccionHistorico = (l: Lugar, ano: number): string =>
  `https://archive-api.open-meteo.com/v1/archive?latitude=${l.latitud.toFixed(2)}&longitude=${l.longitud.toFixed(2)}` +
  `&start_date=${ano - ANOS}-01-01&end_date=${ano - 1}-12-31&daily=temperature_2m_max,temperature_2m_min&timezone=auto`

/** `null` si la respuesta no es la que se espera o trae menos de un año. */
export function calcularTramos(respuesta: unknown): Tramos | null {
  const d = ((respuesta ?? {}) as { daily?: { temperature_2m_max?: unknown; temperature_2m_min?: unknown } }).daily
  const [max, min] = [d?.temperature_2m_max, d?.temperature_2m_min]
  if (!Array.isArray(max) || !Array.isArray(min)) return null
  // Lo que se enseña son medias: la de las horas de día queda a dos tercios entre la mínima y la máxima, y la de la noche, a un cuarto.
  const medias = max.flatMap((a: unknown, i) => {
    const b: unknown = min[i]
    return typeof a === 'number' && typeof b === 'number' ? [b + (a - b) * 0.68, b + (a - b) * 0.25] : []
  }).sort((a, b) => a - b)
  if (medias.length < 730) return null
  const [a, b, c, e] = PARTES.map((p) => Math.floor(medias[Math.floor(p * medias.length)]!)) as [number, number, number, number]
  const fresco = Math.max(b, a + HUECO)
  const templado = Math.max(c, fresco + HUECO)
  return { muchoFrio: a, fresco, templado, calor: Math.max(e, templado + HUECO) }
}
