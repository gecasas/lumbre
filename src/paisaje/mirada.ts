/** Cuándo se puede decir que algo se ha visto: con bastante de él en pantalla y durante un rato. Sin navegador ni reloj. */

export interface Senal {
  /** Lo que se consigue. */
  id: string
  /** Píxeles del dibujo que tienen que estar a la vista para reconocerlo. */
  pixeles: number
  /** Fotograma antes del cual no se sabe aún qué es. */
  desde: number
}

/** Se mira cada tantos fotogramas, y hay que verlo tantas veces: algo más de un segundo. */
export const MIRAR = 4
export const VECES = 4

export interface Mirada {
  /** Si en ese fotograma merece la pena medir. */
  falta: (t: number) => boolean
  /** Apunta lo medido y dice qué se acaba de reconocer. */
  mirar: (t: number, pixeles: number) => string[]
}

export function crearMirada(senales: readonly Senal[]): Mirada {
  let faltan = senales.map((s) => ({ ...s, veces: 0 }))
  return {
    falta: (t) => faltan.some((s) => t >= s.desde),
    mirar(t, pixeles) {
      const ya = faltan.filter((s) => t >= s.desde && pixeles >= s.pixeles && ++s.veces >= VECES)
      faltan = faltan.filter((s) => !ya.includes(s))
      return ya.map((s) => s.id)
    },
  }
}
