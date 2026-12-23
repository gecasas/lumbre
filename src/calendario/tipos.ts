import type { Fecha } from '../reloj/fechas'

export type ClaseEvento = 'evento' | 'examen' | 'entrega' | 'cita'
export interface Evento {
  id: number
  titulo: string
  clase: ClaseEvento
  fecha: Fecha
  /** `HH:MM`. Sin hora, dura todo el día. */
  hora: string | null
  /** Solo con hora. Puede acabar pasada la medianoche. */
  minutos: number | null
  nota: string
}
export type EventoNuevo = Omit<Evento, 'id'>
