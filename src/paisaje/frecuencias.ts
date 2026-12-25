/**
 * Cada cuánto pasa algo en el paisaje. Es el único sitio que hay que tocar para que haya más o menos.
 * Los tiempos son de reloj, no de tener la app abierta.
 */
const MINUTO = 60_000
const HORA = 60 * MINUTO
const DIA = 24 * HORA

/** Lo pequeño de todos los días. */
export const COTIDIANO = {
  /** Cuántos puede haber a la vez, siempre en sitios distintos. */
  aLaVez: 2,
  /** De uno al siguiente: al azar entre estos dos. */
  entre: [1.5 * MINUTO, 5 * MINUTO],
  /** Al abrir la app, el primero llega antes. */
  primero: [20_000, 70_000],
  /** El mismo no se repite antes de esto. */
  descanso: 45 * MINUTO,
  /** Los que son solo de esta estación salen este número de veces más que los de todo el año. */
  deTemporada: 2,
} as const

/** Lo grande: nunca hay dos a la vez. */
export const GRANDES = {
  raro: { cada: 5 * HORA, descanso: 60 * HORA, alDia: 3 },
  'muy-raro': { cada: 10 * DIA, descanso: 35 * DIA, alDia: 1 },
} as const
/** Los que solo pasan en unas fechas o al conseguir algo. */
export const SENALADOS = {
  fecha: { descanso: 3 * HORA },
  logro: { descanso: 5 * DIA },
  /** Pasan un solo día: no pueden esperar tanto como los demás. */
  calma: 15 * MINUTO,
} as const

/** Después de algo grande, y antes del siguiente. */
export const CALMA = 90 * MINUTO
/** Cuando ya puede salir algo grande, sale con esta probabilidad cada minuto: así no aparece nada más abrir la app. */
export const OPORTUNIDAD = 1 / 6
/** El héroe acude a su señal entre estos dos, y solo una de cada dos veces. */
export const ACUDE = [3 * MINUTO, 20 * MINUTO] as const

/** Dentro de su nivel, cuánto sale cada uno. Lo normal es 1. */
export const PESO: Readonly<Record<string, number>> = { pescador: 2.5, peces: 1.5, autobus: 1.3, calamar: 0.45, tiburon: 0.7 }
/** Cuánto sale cada forma, en su orden. Sin esto, todas igual. */
export const PESO_FORMA: Readonly<Record<string, readonly number[]>> = {
  // Nada, una bota, un pez y un pez dorado.
  pescador: [4, 2.5, 5, 0.5],
  // De línea y avioneta.
  avion: [3, 1],
  // Con y sin el helicóptero de las noticias.
  carrera: [2, 1], persecucion: [2, 1], calamar: [1, 1],
  // Patrulla, rescate y con El Boquerón.
  biznaga: [3, 2, 1.5],
}
