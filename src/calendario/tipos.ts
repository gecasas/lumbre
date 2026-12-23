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
  /** Solo lo que viene de Cuando pueda: si se pasa de fecha sin hacer, Hoy lo recuerda. */
  tarea: 'pendiente' | 'hecha' | null
}
export type EventoNuevo = Omit<Evento, 'id'>
