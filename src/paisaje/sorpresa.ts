import type { Cima } from './boqueron/trayecto'
import type { Dibujo, Pincel } from './dibujos'
import type { Tiempo } from './escena'
import type { Estacion, Fiesta } from './estacion'
import type { Rejilla, Rgb } from './rejilla'

export const NIVELES = ['cotidiano', 'raro', 'muy-raro', 'fecha', 'logro'] as const
export type Nivel = (typeof NIVELES)[number]
export const NOMBRE_NIVEL: Record<Nivel, string> = { cotidiano: 'Cotidianos', raro: 'Raros', 'muy-raro': 'Muy raros', fecha: 'De unas fechas', logro: 'Por conseguir algo' }

/** Dónde pasa algo pequeño: dos a la vez no comparten sitio. */
export type Zona = 'cielo' | 'tejados' | 'paseo' | 'mar' | 'playa'

/** Lo que hay fuera cuando se decide si algo puede salir. */
export interface Momento {
  mes: number
  dia: number
  hora: number
  /** Ya no queda luz del sol. */
  noche: boolean
  tiempo: Tiempo
  estacion: Estacion
  fiesta: Fiesta | null
  /** Alguna racha acaba de llegar a los 100 días. */
  cienDias: boolean
}

/** Dónde y con qué luz se dibuja. Las coordenadas del mundo no cambian con el ancho de la ventana. */
export interface Lugar {
  ancho: number
  /** Primera columna del mundo que se ve. */
  origen: number
  noche: boolean
  tiempo: Tiempo
  estacion: Estacion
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

/** Lo que hace una sorpresa ya colocada. `t` avanza 12 veces por segundo desde que sale. Todo depende solo de `t`. */
export interface Numero {
  dura: number
  pintar: (p: Pincel, t: number) => void
}

/**
 * Una sorpresa es un archivo en `sorpresas/` que exporta esto por defecto. Nada más: el motor, el
 * álbum y el panel leen la carpeta.
 */
export interface Sorpresa {
  /** No se cambia nunca: con él se recuerda cuándo salió. */
  id: string
  nombre: string
  nivel: Nivel
  /** Solo en los pequeños. */
  zona?: Zona
  /** Si puede salir de varias maneras, sus nombres. */
  formas?: readonly string[]
  /** La forma que toca con lo que hay fuera. Sin esto, al azar según `PESO_FORMA`. */
  formaDe?: (m: Momento) => number
  /** Quién más sale con esa forma: en el álbum cuentan como vistos. */
  tambien?: (forma: number) => readonly string[]
  /** Para el álbum: a color si ya ha salido y en silueta si no. */
  retrato: Dibujo
  /** Cuándo puede salir. Sin esto, siempre. */
  puede?: (m: Momento) => boolean
  /** De una sola estación o fiesta: sale más mientras dura. */
  deTemporada?: boolean
  /** Algunas veces sale también un rato después de esta otra, sin esperar a su turno. */
  trasDe?: string
  /** No entra en el reparto: sale cuando algo la llama. */
  aPeticion?: boolean
  /** Es pequeña aunque su nivel no sea el cotidiano: no quita a lo grande que haya. */
  discreta?: boolean
  /** Va por la calle: por detrás de la gente, los árboles y las farolas. */
  porLaCalle?: boolean
  /** Fila más alta que toca: lo de arriba no se vuelve a pintar. */
  arriba: number
  montar: (l: Lugar) => Numero
}

/** Lo que no puede coincidir con otro igual. */
export const esGrande = (s: Sorpresa): boolean => s.nivel !== 'cotidiano' && !s.discreta

/** Sube al salir y baja al irse: de 0 a 1. */
export const presencia = (t: number, dura: number, tarda = 14): number => Math.min(1, (t + 1) / tarda, (dura - t) / tarda)

/** El aire está limpio y no cae nada. */
export const buenTiempo = (m: Pick<Momento, 'tiempo'>): boolean => ['despejado', 'nuboso', 'cubierto'].includes(m.tiempo)
/** No cae nada y se ve: con viento también vale. */
export const seco = (m: Pick<Momento, 'tiempo'>): boolean => buenTiempo(m) || m.tiempo === 'viento'
/** Hay luz y la gente está en la calle. */
export const deDia = (m: Pick<Momento, 'noche' | 'hora'>): boolean => !m.noche && m.hora >= 8
