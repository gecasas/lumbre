import type { Astro } from './astros'
import type { Luz } from './luz'

export type Tiempo = 'despejado' | 'lluvia'

/** Todo lo que una escena necesita saber del mundo. Cambia como mucho una vez por minuto. */
export interface Ambiente {
  luz: Luz
  /** Altura del sol en grados: decide qué ventanas están encendidas. */
  alturaSol: number
  astro: Astro
  /** Altura del sol a mediodía: en invierno el arco es más bajo. */
  cenit: number
  faseLunar: number
  hora: number
  tiempo: Tiempo
}

export interface EscenaMontada {
  /** Rehace las capas guardadas. Es lo caro; solo se llama si cambia el ambiente. */
  preparar(ambiente: Ambiente): void
  /** Pinta un fotograma a partir de las capas. `tic` avanza unas 12 veces por segundo. */
  pintar(ctx: CanvasRenderingContext2D, tic: number): void
}

/** Un escenario intercambiable: Málaga hoy, un campo fantástico más adelante. */
export interface Escena {
  id: string
  nombre: string
  /** Alto fijo en píxeles de la escena; el ancho lo pone la ventana. */
  alto: number
  montar(ancho: number): EscenaMontada
}
