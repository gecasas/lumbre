/** Cumpleaños, vacaciones y fiestas juntos, listos para pintarlos en un calendario. Solo se ven: no tocan ni hábitos ni rachas. */
import { aNumero, diaSemana, type Fecha } from '../reloj/fechas'
import type { Dibujo } from './dibujos'
import { fiestasDe, type Sitio } from './fiestas'
import { tx } from '../idioma'

export interface Vacaciones {
  id: number
  nombre: string
  desde: Fecha
  /** El último día, incluido. */
  hasta: Fecha
}

/** `MM-DD`. Sin año: ni hace falta ni se pregunta. */
export type Cumple = string
export const CLAVE_CUMPLE = 'cumpleanos'
/** Se pone al preguntarlo, se conteste o no: no se pregunta dos veces. */
export const CLAVE_PREGUNTADO = 'cumpleanos.preguntado'
/** Con «no», no se enseñan. */
export const CLAVE_FIESTAS = 'fiestas'

const DIAS_DEL_MES = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const
export const diasDelMes = (mes: number): number => DIAS_DEL_MES[mes - 1] ?? 0
export const escribirCumple = (dia: number, mes: number): Cumple => `${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
export function leerCumple(texto: string | undefined): Cumple | null {
  if (!texto || !/^\d\d-\d\d$/.test(texto)) return null
  const [mes, dia] = texto.split('-').map(Number) as [number, number]
  return dia >= 1 && dia <= diasDelMes(mes) ? texto : null
}
export const esBisiesto = (ano: number): boolean => (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0
/** Quien nació un 29 de febrero lo ve el 28 los años que no lo tienen. */
export const cumpleEn = (c: Cumple, ano: number): Fecha => `${ano}-${c === '02-29' && !esBisiesto(ano) ? '02-28' : c}`

export const tocaPreguntar = (ajustes: ReadonlyMap<string, string>): boolean => !ajustes.has(CLAVE_PREGUNTADO) && !ajustes.has(CLAVE_CUMPLE)

export interface Fuentes {
  cumple: Cumple | null
  vacaciones: readonly Vacaciones[]
  /** `null` si están ocultas. */
  fiestas: Sitio | null
}
export interface DiaEspecial {
  /** Lo que se dibuja: el cumpleaños manda. `null` si solo hay vacaciones, que ya se ven en su franja. */
  dibujo: Dibujo | null
  /** Cumpleaños y fiestas, en orden. */
  marcas: readonly { nombre: string; dibujo: Dibujo }[]
  vacaciones: readonly Vacaciones[]
}

export function diasEspeciales(desde: Fecha, hasta: Fecha, { cumple, vacaciones, fiestas }: Fuentes): Map<Fecha, DiaEspecial> {
  const dias = new Map<Fecha, { marcas: { nombre: string; dibujo: Dibujo }[]; vacaciones: Vacaciones[] }>()
  const en = (f: Fecha) => {
    const hay = dias.get(f) ?? { marcas: [], vacaciones: [] }
    dias.set(f, hay)
    return hay
  }
  const dentro = (f: Fecha) => f >= desde && f <= hasta
  for (let ano = Number(desde.slice(0, 4)); ano <= Number(hasta.slice(0, 4)); ano++) {
    if (cumple && dentro(cumpleEn(cumple, ano))) en(cumpleEn(cumple, ano)).marcas.push({ nombre: tx.fechas.tuCumple, dibujo: 'tarta' })
    if (fiestas) for (const f of fiestasDe(ano, fiestas)) if (dentro(f.fecha)) en(f.fecha).marcas.push({ nombre: f.nombre, dibujo: f.dibujo })
  }
  const [a, b] = [aNumero(desde), aNumero(hasta)]
  for (const v of [...vacaciones].sort(antes)) {
    for (let n = Math.max(a, aNumero(v.desde)); n <= Math.min(b, aNumero(v.hasta)); n++) en(new Date(n * 86_400_000).toISOString().slice(0, 10)).vacaciones.push(v)
  }
  return new Map([...dias].map(([f, d]) => [f, { ...d, dibujo: d.marcas[0]?.dibujo ?? null }]))
}
const antes = (x: Vacaciones, y: Vacaciones) => (x.desde < y.desde ? -1 : x.desde > y.desde ? 1 : x.id - y.id)

/** Con un guion invisible donde se puede partir una palabra larga: solo sale en la ventana estrecha (`fechas.css`). */
export const partible = (nombre: string): string => nombre.replace(/(?<=\p{L}{4})(?=(?:ción|tion|buena|day|lada|late)(?!\p{L}))/gu, '\u00AD')

/** Todo lo que pasa ese día, para leerlo. */
export const nombresDe = (d: DiaEspecial | undefined): string[] =>
  d ? [...d.marcas.map((m) => m.nombre), ...d.vacaciones.map((v) => tx.fechas.vacaciones(v.nombre))] : []

export interface Franja {
  vacaciones: Vacaciones
  /** Desde 0, sobre una rejilla de siete columnas. */
  fila: number
  columna: number
  largo: number
  /** Si aquí empiezan o acaban de verdad, y no solo la semana. */
  empieza: boolean
  acaba: boolean
}

/**
 * Las vacaciones como tramos seguidos dentro de cada semana. Si dos se pisan, en cada día se ve la que empezó antes;
 * el detalle del día las dice todas.
 */
export function franjas(dias: readonly Fecha[], especiales: ReadonlyMap<Fecha, DiaEspecial>): Franja[] {
  const lista: Franja[] = []
  const hueco = dias[0] ? diaSemana(aNumero(dias[0])) : 0
  dias.forEach((d, i) => {
    const v = especiales.get(d)?.vacaciones[0]
    if (!v) return
    const [fila, columna] = [Math.floor((i + hueco) / 7), (i + hueco) % 7]
    const ultima = lista.at(-1)
    if (ultima?.vacaciones.id === v.id && ultima.fila === fila && ultima.columna + ultima.largo === columna) {
      ultima.largo++
      ultima.acaba = v.hasta === d
    } else lista.push({ vacaciones: v, fila, columna, largo: 1, empieza: v.desde === d, acaba: v.hasta === d })
  })
  return lista
}

export function problemaVacaciones({ nombre, desde, hasta }: { nombre: string; desde: string; hasta: string }): string | null {
  if (!nombre.trim()) return tx.fechas.problema.sinNombre
  if (!desde || desde < '1900-01-01') return tx.fechas.problema.sinInicio
  if (!hasta) return tx.fechas.problema.sinFin
  if (hasta < desde) return tx.fechas.problema.alReves
  return aNumero(hasta) - aNumero(desde) > 366 ? tx.fechas.problema.larguisimas : null
}
