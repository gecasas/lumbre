import type { Evento } from '../calendario/tipos'
import type { Fecha } from '../reloj/fechas'

/** Un calendario elegido. Su enlace está en el llavero: aquí no llega nunca. */
export interface CalendarioGoogle {
  id: number
  /** Al azar y solo suya: tras restaurar una copia, el mismo `id` puede ser otro calendario. */
  clave: string
  nombre: string
  color: string
  visible: boolean
}

export interface OcultoGoogle {
  id: number
  calendarioId: number
  uid: string
  /** Qué día de la serie. `null` es la serie entera. */
  ocurrencia: string | null
  titulo: string
  fecha: Fecha
}

/** Lo que dice un evento. Las repeticiones de una serie comparten la suya. */
export interface Ficha {
  uid: string
  /** Vacío si no tiene. */
  titulo: string
  lugar: string
  descripcion: string
  repite: boolean
}

/** Una vez que pasa un evento, ya en la hora de este ordenador. */
export interface Ocurrencia {
  ficha: Ficha
  /** Su inicio original. No cambia aunque la muevan de día. */
  clave: string
  desde: Fecha
  /** `HH:MM`. Sin hora, dura días enteros. */
  hora: string | null
  /** El último día, incluido. */
  hasta: Fecha
  horaFin: string | null
  /** Lo que dura en el reloj de la pared. Sin hora, `null`. */
  minutos: number | null
}

/** Lo que lleva un día del calendario. Uno de varios días sale en cada uno, como una parte. */
export interface EventoGoogle extends Evento {
  google: { calendario: CalendarioGoogle; ocurrencia: Ocurrencia; parte: number; partes: number }
}
/** Lo que enseñan el calendario y Hoy: lo de Lumbre, que se edita, y lo de Google, que solo se mira. */
export type EventoVisto = Evento & Partial<Pick<EventoGoogle, 'google'>>
export const esDeGoogle = (e: EventoVisto): e is EventoGoogle => e.google !== undefined

/** Los que se quedarían sin enlace al restaurar o importar. Con la base dañada se sabe cuántos hay, pero no su nombre. */
export interface PorReconectar {
  nombres: string[]
  sinNombre: number
}

/** Por qué no se ha podido actualizar. Los pone `src-tauri/src/google/mod.rs`; `ilegible`, la lectura. */
export type MotivoGoogle = 'red' | 'enlace' | 'llavero' | 'sin_enlace' | 'raro' | 'ilegible'
export type Actualizado = { actualizado: number } | { fallo: MotivoGoogle }
