import type { Fecha } from '../reloj/fechas'

export interface Paso {
  id: number
  texto: string
  /** El día en que se hizo. */
  hecho: Fecha | null
}
export interface Objetivo {
  id: number
  nombre: string
  color: string
  nota: string
  archivado: boolean
  /** En su orden. */
  pasos: Paso[]
}
