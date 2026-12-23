import type { Fecha } from '../reloj/fechas'

export type TipoHabito = 'si_no' | 'contador' | 'cantidad' | 'dejar'
export type Margen = 0 | 1 | 2

/** Metas, pasos y valores van en centésimas enteras. Un «sí» es 1, es decir, 100. */
export const UNO = 100
/** Los días que tocan son una máscara: el bit 0 es el lunes y el 6, el domingo. */
export const TODOS_LOS_DIAS = 0b1111111

/** Vale desde su fecha hasta la siguiente configuración: así un cambio no reescribe el pasado. */
export interface Config {
  desde: Fecha
  /** Falso mientras el hábito está archivado. */
  activo: boolean
  dias: number
  margen: Margen
  meta: number
}

export interface DatosHabito {
  nombre: string
  /** Nombre de la paleta, nunca un código. */
  color: string
  unidad: string
  paso: number
  enRueda: boolean
  /** Se ve como tarjeta con gráfica y no en la lista. Solo contadores y cantidades. */
  enTarjeta: boolean
}

/** Lo que las reglas necesitan saber de un hábito. */
export interface Historial {
  tipo: TipoHabito
  /** Ordenadas por fecha. La primera marca el inicio del hábito. */
  configs: readonly Config[]
  /** Solo hay registro si el valor es mayor que cero. En «dejar algo», es una recaída. */
  registros: ReadonlyMap<Fecha, number>
}

export interface Habito extends DatosHabito, Historial {
  id: number
  orden: number
  /** Su sitio entre las tarjetas, si es una. */
  sitio: number | null
  /** Días en que se contestó «No lo hice». Solo evita volver a preguntar: no entra en ningún cálculo. */
  noHechos: ReadonlySet<Fecha>
}

export type MotivoPausa = 'vacaciones' | 'viaje' | 'enfermedad' | 'otro'

export interface Pausa {
  id: number
  desde: Fecha
  /** Último día en pausa. `null` si sigue abierta. */
  hasta: Fecha | null
  motivo: MotivoPausa
  nota: string
}
