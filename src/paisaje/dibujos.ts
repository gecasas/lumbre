/** Dibujos pequeños hechos con letras: cada letra es un color de su paleta y el punto, transparente. */
import { Capa, crearCapa, hex, mezclar, umbral, type Rgb } from './rejilla'

export interface Dibujo {
  ancho: number
  alto: number
  filas: readonly string[]
  colores: Readonly<Record<string, Rgb>>
}

export function dibujo(arte: string, colores: Record<string, string>): Dibujo {
  const filas = arte.split('\n').filter((f) => f.trim())
  return { filas, alto: filas.length, ancho: Math.max(...filas.map((f) => f.length)), colores: Object.fromEntries(Object.entries(colores).map(([l, c]) => [l, hex(c)])) }
}

/** Con un borde oscuro de un píxel, para que se distinga delante de la ciudad. Crece un píxel por cada lado. */
export function conBorde(d: Dibujo, color = '#1f1c2b'): Dibujo {
  const hay = (x: number, y: number) => d.colores[d.filas[y]?.[x] ?? '.'] !== undefined
  const filas = Array.from({ length: d.alto + 2 }, (_, j) => Array.from({ length: d.ancho + 2 }, (__, i) => {
    const [x, y] = [i - 1, j - 1]
    if (hay(x, y)) return d.filas[y]![x]!
    return hay(x - 1, y) || hay(x + 1, y) || hay(x, y - 1) || hay(x, y + 1) ? '#' : '.'
  }).join(''))
  return { ancho: d.ancho + 2, alto: d.alto + 2, filas, colores: { ...d.colores, '#': hex(color) } }
}

/** Las letras mayúsculas brillan con luz propia: la noche no las oscurece. */
export const colorear = (d: Dibujo, tinte: (c: Rgb) => Rgb = (c) => c, alReves = false): Capa =>
  crearCapa(d.ancho, d.alto, (x, y) => {
    const letra = d.filas[y]![alReves ? d.ancho - 1 - x : x]
    const c = letra && d.colores[letra]
    return !c ? null : letra >= 'A' && letra <= 'Z' ? c : tinte(c)
  })

/** Solo el contorno relleno, para lo que aún no se ha descubierto. */
export const silueta = (d: Dibujo, color: Rgb): Capa => crearCapa(d.ancho, d.alto, (x, y) => (d.colores[d.filas[y]![x] ?? '.'] ? color : null))

/** Lo que se dibuja de más cada fotograma: gente, gaviotas y sorpresas. */
export interface Pincel {
  /** `presencia` de 0 a 1 lo hace aparecer por puntos. `detras`, solo donde hay cielo o mar abierto. */
  poner(capa: Capa, x: number, y: number, como?: { presencia?: number; detras?: boolean }): void
  punto(x: number, y: number, color: number, detras?: boolean): void
  linea(x0: number, y0: number, x1: number, y1: number, color: number, detras?: boolean): void
}

/** `tapa` dice qué píxeles quedan detrás de algo. */
export function crearPincel(cuadro: Capa, tierra: () => Capa, tapa?: (i: number) => boolean): Pincel {
  const { ancho, alto, datos } = cuadro
  const punto = (x: number, y: number, color: number, detras = false) => {
    x = Math.round(x)
    y = Math.round(y)
    if (x < 0 || y < 0 || x >= ancho || y >= alto) return
    const i = y * ancho + x
    if ((detras && tierra().datos[i]) || tapa?.(i)) return
    datos[i] = color
  }
  return {
    punto,
    poner(capa, x, y, { presencia = 1, detras = false } = {}) {
      x = Math.round(x)
      y = Math.round(y)
      if (presencia >= 1 && !detras && !tapa) return cuadro.poner(capa, x, y)
      if (presencia <= 0) return
      for (let j = 0; j < capa.alto; j++)
        for (let i = 0; i < capa.ancho; i++) {
          const v = capa.datos[j * capa.ancho + i]!
          if (v && umbral(i, j) < presencia) punto(x + i, y + j, v, detras)
        }
    },
    linea(x0, y0, x1, y1, color, detras) {
      const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))))
      for (let i = 0; i <= n; i++) punto(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, color, detras)
    },
  }
}

/** Oscurece un color de día según la hora, sin llegar a perderlo: `conserva` es la parte que se queda igual. */
export const crearTinte = (filtro: Rgb, conserva = 0.3) => (c: Rgb): Rgb => mezclar([c[0] * filtro[0], c[1] * filtro[1], c[2] * filtro[2]], c, conserva)
