import type { Fecha } from '../reloj/fechas'

/** Una tarjeta suelta: apunta un número al día, sin meta ni racha. En centésimas, como todo. */
export interface DatosTarjeta {
  nombre: string
  /** Nombre de la paleta, nunca un código. */
  color: string
  unidad: string
  paso: number
  archivada: boolean
}
export interface Tarjeta extends DatosTarjeta {
  id: number
  /** Comparte numeración con `Habito.sitio`. */
  orden: number
  /** El cero vale: no es lo mismo que no haberlo apuntado. */
  apuntes: ReadonlyMap<Fecha, number>
}

export type Nivel = 1 | 2 | 3 | 4 | 5
export interface Animo {
  fecha: Fecha
  animo: Nivel | null
  energia: Nivel | null
  nota: string
}

export interface Pendiente {
  id: number
  texto: string
  fecha: Fecha | null
  /** `HH:MM`, solo si hay fecha. */
  hora: string | null
  /** El día en que se hizo. */
  hecho: Fecha | null
}
