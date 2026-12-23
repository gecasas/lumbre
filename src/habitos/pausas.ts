import { aNumero, sumarDias, type Fecha } from '../reloj/fechas'
import type { Pausa } from './tipos'

type Rango = Pick<Pausa, 'desde' | 'hasta'>

/** Tramos en números de día, ordenados y sin solapes. Una pausa abierta acaba en infinito. */
export function unirPausas(pausas: readonly Rango[]): [desde: number, hasta: number][] {
  const tramos = pausas
    .map((p): [number, number] => [aNumero(p.desde), p.hasta === null ? Infinity : aNumero(p.hasta)])
    .sort((a, b) => a[0] - b[0])
  const unidos: [number, number][] = []
  for (const [desde, hasta] of tramos) {
    const ultimo = unidos.at(-1)
    if (ultimo && desde <= ultimo[1]) ultimo[1] = Math.max(ultimo[1], hasta)
    else unidos.push([desde, hasta])
  }
  return unidos
}

const cubre = (p: Rango, dia: Fecha): boolean => p.desde <= dia && (p.hasta === null || dia <= p.hasta)

/** Las pausas que afectan a un día. Si hay varias, para las reglas son una sola. */
export const pausasDe = (pausas: readonly Pausa[], dia: Fecha): Pausa[] => pausas.filter((p) => cubre(p, dia))

export interface CambioPausas {
  guardar: Pausa[]
  borrar: number[]
}

/** Termina todas las que cubren hoy: hoy ya cuenta. La que empezaba hoy no llegó a pausar nada y se borra. */
export function terminarPausas(pausas: readonly Pausa[], hoy: Fecha): CambioPausas {
  const cambio: CambioPausas = { guardar: [], borrar: [] }
  for (const p of pausasDe(pausas, hoy)) {
    if (p.desde === hoy) cambio.borrar.push(p.id)
    else cambio.guardar.push({ ...p, hasta: sumarDias(hoy, -1) })
  }
  return cambio
}
