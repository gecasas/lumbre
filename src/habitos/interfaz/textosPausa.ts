import { diaYMes } from '../../reloj/textos'
import type { MotivoPausa, Pausa } from '../tipos'
import { tx } from '../../idioma'

export const MOTIVOS: readonly MotivoPausa[] = ['vacaciones', 'viaje', 'enfermedad', 'otro']
export const motivo = (p: Pausa): string => p.nota || tx.pausas.motivos[p.motivo]

export function periodo(p: Pausa): string {
  if (p.hasta === null) return tx.pausas.periodo.abierta(diaYMes(p.desde))
  return p.desde === p.hasta ? tx.pausas.periodo.uno(diaYMes(p.desde)) : tx.pausas.periodo.dos(diaYMes(p.desde), diaYMes(p.hasta))
}
