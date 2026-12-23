import { diaYMes } from '../../reloj/textos'
import type { MotivoPausa, Pausa } from '../tipos'

export const MOTIVOS: readonly (readonly [MotivoPausa, string])[] = [
  ['vacaciones', 'Vacaciones'],
  ['viaje', 'Viaje'],
  ['enfermedad', 'Enfermedad'],
  ['otro', 'Otro'],
]
export const motivo = (p: Pausa): string => p.nota || MOTIVOS.find(([m]) => m === p.motivo)![1]

export function periodo(p: Pausa): string {
  if (p.hasta === null) return `desde el ${diaYMes(p.desde)}, sin fecha de fin`
  return p.desde === p.hasta ? `el ${diaYMes(p.desde)}` : `del ${diaYMes(p.desde)} al ${diaYMes(p.hasta)}`
}
