import { aFecha, aNumero, diaSemana, type Fecha } from '../reloj/fechas'
import { unirPausas } from './pausas'
import type { Config, Historial, Pausa, TipoHabito } from './tipos'

export type EstadoDia =
  | 'sin_empezar'
  | 'archivado'
  /** En pausa y sin hacer: ni suma ni es un fallo. Lo hecho en pausa es `hecho`, como cualquier otro día. */
  | 'pausa'
  | 'futuro'
  /** Cumplido, o sin recaída en «dejar algo». */
  | 'hecho'
  /** Hoy, todavía sin marcar. */
  | 'pendiente'
  /** Sin cumplir, o recaída. Puede estar dentro del margen. */
  | 'fallo'
  /** No tocaba y no cuenta. */
  | 'libre'

export interface Situacion {
  dia: Fecha
  estado: EstadoDia
  /** Racha al acabar ese día; hoy, la que hay ahora mismo. */
  racha: number
  mejor: number
  /** Días seguidos sin cumplir al acabar ese día. */
  fallos: number
  /** Si sale en la lista de Hoy de ese día. */
  enHoy: boolean
  /** «Hoy toca o pierdes la racha». */
  aviso: boolean
  /** Si es uno de los días que tocan. En «dejar algo», todos. */
  toca: boolean
  /** Qué parte de la meta se cumplió, de 0 a 1. */
  parte: number
  /** Ese día se cayó en algo que se está dejando. Un hábito sin hacer nunca lo es. */
  recaida: boolean
  /** Ese día, que ya ha llegado, cae en una pausa, se haya hecho o no. */
  enPausa: boolean
}

const toca = (c: Config, dia: number): boolean => ((c.dias >> diaSemana(dia)) & 1) === 1

/** Recorre el historial una sola vez y devuelve cada día del rango pedido. */
export function evaluarRango(h: Historial, pausas: readonly Pausa[], desde: Fecha, hasta: Fecha, hoy: Fecha): Situacion[] {
  const primero = aNumero(desde)
  const ultimo = aNumero(hasta)
  const actual = aNumero(hoy)
  const configs = h.configs.map((c) => ({ ...c, numero: aNumero(c.desde) }))
  const registros = new Map([...h.registros].map(([f, v]) => [aNumero(f), v]))
  const tramos = unirPausas(pausas)
  const dejar = h.tipo === 'dejar'

  const salida: Situacion[] = []
  let racha = 0
  let mejor = 0
  let fallos = 0
  let iConfig = -1
  let iPausa = 0

  for (let d = Math.min(primero, configs[0]?.numero ?? primero); d <= ultimo; d++) {
    while (iConfig + 1 < configs.length && configs[iConfig + 1]!.numero <= d) iConfig++
    while (iPausa < tramos.length && tramos[iPausa]![1] < d) iPausa++
    const config = configs[iConfig]
    const enPausa = iPausa < tramos.length && tramos[iPausa]![0] <= d
    const valor = registros.get(d) ?? 0

    let estado: EstadoDia
    let enHoy = false
    let aviso = false
    let leToca = false
    const recaida = dejar && valor > 0 && d <= actual && !enPausa && config !== undefined
    const parte = !config ? 0 : dejar ? (valor > 0 ? 0 : 1) : Math.min(1, valor / config.meta)

    if (!config) estado = 'sin_empezar'
    else if (!config.activo) {
      // Solo puede haber algo marcado el mismo día en que se archivó: eso sí cuenta.
      estado = 'archivado'
      if (dejar && valor > 0) racha = 0
      else if (!dejar && valor >= config.meta) {
        racha++
        fallos = 0
      }
    } else {
      leToca = dejar || toca(config, d)
      enHoy = leToca
      if (d > actual) estado = 'futuro'
      else if (enPausa) {
        estado = 'pausa'
        if (!dejar && valor >= config.meta) {
          estado = 'hecho'
          racha++
          fallos = 0
        }
      }
      else if (dejar) {
        estado = valor > 0 ? 'fallo' : 'hecho'
        racha = valor > 0 ? 0 : racha + 1
      } else {
        const sePerderia = racha > 0 && (leToca || fallos > 0) && fallos + 1 > config.margen
        enHoy ||= sePerderia
        const cumplido = valor >= config.meta
        // Sin margen, el aviso saldría todos los días y dejaría de avisar.
        aviso = sePerderia && config.margen > 0 && d === actual && !cumplido
        if (cumplido) {
          estado = 'hecho'
          racha++
          fallos = 0
        } else if (d === actual) estado = enHoy ? 'pendiente' : 'libre'
        else if (leToca || fallos > 0) {
          // Con la racha ya perdida, un día que no toca no se enseña como fallo.
          estado = leToca || racha > 0 ? 'fallo' : 'libre'
          fallos++
          if (fallos > config.margen) racha = 0
        } else estado = 'libre'
      }
    }
    mejor = Math.max(mejor, racha)
    if (d >= primero) salida.push({ dia: aFecha(d), estado, racha, mejor, fallos, enHoy, aviso, toca: leToca, parte, recaida, enPausa: enPausa && d <= actual })
  }
  return salida
}

export const evaluar = (h: Historial, pausas: readonly Pausa[], dia: Fecha, hoy: Fecha): Situacion =>
  evaluarRango(h, pausas, dia, dia, hoy)[0]!

/** En pausa también, salvo en «dejar algo»: ahí no hay nada que hacer, y una recaída en pausa no cuenta. */
export const sePuedeMarcar = (s: Situacion, tipo: TipoHabito): boolean =>
  !['sin_empezar', 'archivado', 'futuro'].includes(s.estado) && !(tipo === 'dejar' && s.enPausa)

/** «3 de 5»: uno en pausa solo entra si se ha hecho, para que no baje el resultado. */
export function contarDia(situaciones: readonly Situacion[]): { hechos: number; cuentan: number } {
  const cuentan = situaciones.filter((s) => s.estado !== 'pausa')
  return { hechos: cuentan.filter((s) => s.estado === 'hecho').length, cuentan: cuentan.length }
}

export const NIVELES_FUEGO = [1, 3, 7, 14, 30, 100, 365] as const
/** De 1 a 7, o 0 si no hay racha. */
export const nivelFuego = (racha: number): number => NIVELES_FUEGO.filter((n) => racha >= n).length
