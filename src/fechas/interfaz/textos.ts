import type { Cumple, Vacaciones } from '../especiales'
import { diaYMes } from '../../reloj/textos'
import { tx } from '../../idioma'

/** «5 de marzo». El 2000 es bisiesto: vale también para el 29 de febrero. */
export const cumpleEscrito = (c: Cumple): string => diaYMes(`2000-${c}`)

/** «del 1 al 15 de agosto de 2027», con el mes o el año repetidos solo si cambian. */
export function periodoVacaciones({ desde, hasta }: Pick<Vacaciones, 'desde' | 'hasta'>): string {
  const [a, b] = [desde.slice(0, 4), hasta.slice(0, 4)]
  if (desde === hasta) return tx.fechas.periodo.uno(diaYMes(desde), a)
  if (a !== b) return tx.fechas.periodo.dosAnos(diaYMes(desde), a, diaYMes(hasta), b)
  return tx.fechas.periodo.dos(desde.slice(0, 7) === hasta.slice(0, 7) ? Number(desde.slice(8)) : diaYMes(desde), diaYMes(hasta), b)
}
