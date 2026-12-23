import type { Fecha } from '../reloj/fechas'

export interface Categoria {
  id: number
  nombre: string
  color: string
  archivada: boolean
}
export interface Movimiento {
  id: number
  fecha: Fecha
  concepto: string
  /** Céntimos enteros: positivo es un ingreso y negativo, un gasto. */
  centimos: number
  categoriaId: number | null
}
/** El límite de gasto vale desde un mes en adelante. */
export interface Limite {
  /** El primer día del mes. */
  desde: Fecha
  /** `null`: sin límite. */
  centimos: number | null
}
