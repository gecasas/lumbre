import type { Cima } from './boqueron/trayecto'
import type { Dibujo, Pincel } from './dibujos'
import type { Tiempo } from './escena'
import type { Rejilla, Rgb } from './rejilla'

export type Frecuencia = 'diaria' | 'semanal' | 'mensual' | 'fecha' | 'logro'

/** Lo que hay fuera cuando se decide si algo puede salir. */
export interface Momento {
  mes: number
  dia: number
  hora: number
  /** Ya no queda luz del sol. */
  noche: boolean
  tiempo: Tiempo
  /** Alguna racha acaba de llegar a los 100 días. */
  cienDias: boolean
}

/** Dónde y con qué luz se dibuja. Las coordenadas del mundo no cambian con el ancho de la ventana. */
export interface Lugar {
  ancho: number
  /** Primera columna del mundo que se ve. */
  origen: number
  noche: boolean
  /** Un color de día, con la luz de ahora. */
  tinte: (c: Rgb) => Rgb
  /** Fila del tejado en una columna del mundo. */
  tejado: (x: number) => number
  ciudad: Rejilla
  /** Lo más alto que se ha construido en una columna del mundo, si hay algo. */
  cima: (x: number) => Cima | null
  /** La columna de la Farola. */
  farola: number
  /** Distinta cada vez que sale; la misma si hay que volver a montarla a medias. */
  semilla: number
  /** Cuál de sus `formas` toca. */
  forma: number
  /** Si algún barco con mástil va a pasar por delante de ese tramo del paseo mientras dura la sorpresa. */
  hayBarco: (x: number, ancho: number) => boolean
}

/**
 * Una sorpresa es un archivo en `sorpresas/` que exporta esto por defecto. Nada más: el motor, el
 * álbum y el panel leen la carpeta.
 */
export interface Sorpresa {
  /** No se cambia nunca: con él se recuerda cuándo salió. */
  id: string
  nombre: string
  frecuencia: Frecuencia
  /** Si puede salir de varias maneras, sus nombres. Cada vez toca una al azar. */
  formas?: readonly string[]
  /** Para el álbum: a color si ya ha salido y en silueta si no. */
  retrato: Dibujo
  /** Cuándo puede salir. Sin esto, siempre. */
  puede?: (m: Momento) => boolean
  /** Algunas veces sale también un rato después de esta otra, sin esperar a su turno. */
  trasDe?: string
  /** Fila más alta que toca: lo de arriba no se vuelve a pintar. */
  arriba: number
  /** `t` avanza 12 veces por segundo desde que sale. Todo depende solo de `t`. */
  montar: (l: Lugar) => { dura: number; pintar: (p: Pincel, t: number) => void }
}

/** Sube al salir y baja al irse: de 0 a 1. */
export const presencia = (t: number, dura: number, tarda = 14): number => Math.min(1, (t + 1) / tarda, (dura - t) / tarda)

/** El aire está limpio y no cae nada. */
export const buenTiempo = (m: Momento): boolean => ['despejado', 'nuboso', 'cubierto'].includes(m.tiempo)
