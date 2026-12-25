import type { Astro } from './astros'
import type { Epoca } from './estacion'
import type { Luz } from './luz'
import type { Sorpresa } from './sorpresa'

export const TIEMPOS = ['despejado', 'nuboso', 'cubierto', 'viento', 'niebla', 'lluvia', 'tormenta', 'nieve'] as const
export type Tiempo = (typeof TIEMPOS)[number]
export const NOMBRE_TIEMPO: Record<Tiempo, string> = { despejado: 'Despejado', nuboso: 'Nubes', cubierto: 'Cubierto', viento: 'Viento', niebla: 'Niebla', lluvia: 'Lluvia', tormenta: 'Tormenta', nieve: 'Nieve' }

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
  epoca: Epoca
  /** Se está probando desde el panel: lo que tarda minutos, que tarde segundos. */
  deprisa: boolean
}

/** Lo que cambia de una vez a otra en la misma sorpresa. */
export interface Aparicion {
  semilla: number
  forma: number
}

export interface EscenaMontada {
  /** Rehace las capas guardadas. Es lo caro; solo se llama si cambia el ambiente. */
  preparar(ambiente: Ambiente): void
  /** Pinta un fotograma a partir de las capas. `tic` avanza unas 12 veces por segundo; `t`, desde que salió la sorpresa. */
  pintar(ctx: CanvasRenderingContext2D, tic: number, t?: number): void
  /** Pone o quita la sorpresa. Devuelve cuántos fotogramas dura. */
  actuar(sorpresa: Sorpresa | null, como?: Aparicion): number
}

/** Un escenario intercambiable: Málaga hoy, un campo fantástico más adelante. */
export interface Escena {
  id: string
  nombre: string
  /** Alto fijo en píxeles de la escena; el ancho lo pone la ventana. */
  alto: number
  montar(ancho: number): EscenaMontada
  /** Si ese punto es el que abre el panel secreto. */
  esSecreto(x: number, y: number, ancho: number): boolean
  /** Dónde está, en píxeles del dibujo. `null` si con ese ancho no se ve entero. */
  zonaSecreta(ancho: number): { x: number; y: number; ancho: number; alto: number } | null
}
