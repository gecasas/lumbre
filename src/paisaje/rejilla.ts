/** Lienzo de índices de color: se dibuja una vez y se colorea tantas veces como cambie la luz. */

export type Rgb = readonly [number, number, number]

/** Umbrales 0..15 de tramado ordenado 4×4. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
export const umbral = (x: number, y: number): number => (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16

export const mezclar = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]

export const hex = (c: string): Rgb => {
  const n = parseInt(c.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}

/** Azar repetible: la ciudad es la misma en cada arranque. */
export function azar(semilla: number): () => number {
  let s = semilla >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), s | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Un número de 0 a 1 que siempre es el mismo para los mismos dos. */
export const suerte = (a: number, b: number): number => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return x - Math.floor(x)
}

export class Rejilla {
  readonly celdas: Uint8Array

  constructor(readonly ancho: number, readonly alto: number) {
    this.celdas = new Uint8Array(ancho * alto)
  }

  /** El color 0 es transparente. */
  punto(x: number, y: number, c: number): void {
    x = Math.round(x)
    y = Math.round(y)
    if (x >= 0 && y >= 0 && x < this.ancho && y < this.alto) this.celdas[y * this.ancho + x] = c
  }

  leer(x: number, y: number): number {
    return x >= 0 && y >= 0 && x < this.ancho && y < this.alto ? this.celdas[y * this.ancho + x]! : 0
  }

  caja(x: number, y: number, w: number, h: number, c: number): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.punto(x + i, y + j, c)
  }

  linea(x0: number, y0: number, x1: number, y1: number, c: number): void {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
    for (let i = 0; i <= n; i++) this.punto(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c)
  }

  elipse(cx: number, cy: number, rx: number, ry: number, c: number): void {
    for (let j = -Math.ceil(ry); j <= ry; j++)
      for (let i = -Math.ceil(rx); i <= rx; i++)
        if ((i / rx) ** 2 + (j / ry) ** 2 <= 1) this.punto(cx + i, cy + j, c)
  }

  /** Rellena cada columna desde la altura que da `perfil` hasta `base`. */
  relieve(x0: number, x1: number, base: number, perfil: (x: number) => number, c: number): void {
    for (let x = x0; x < x1; x++) for (let y = Math.round(perfil(x)); y < base; y++) this.punto(x, y, c)
  }
}

/** Una imagen ya coloreada en memoria, un número por píxel. El 0 es transparente. */
export class Capa {
  readonly imagen: ImageData
  readonly datos: Uint32Array

  constructor(readonly ancho: number, readonly alto: number) {
    this.imagen = new ImageData(ancho, alto)
    this.datos = new Uint32Array(this.imagen.data.buffer)
  }

  /** Copia filas enteras de otra capa igual de ancha y sin huecos, desde la fila `desde` de aquella. */
  cubrir(c: Capa, y: number, desde = 0): void {
    this.datos.set(c.datos.subarray(desde * c.ancho), (y + desde) * this.ancho)
  }

  /** Pone encima otra capa, o solo sus filas de `desde` a `hasta`. */
  poner(c: Capa, x: number, y: number, desde = 0, hasta = c.alto): void {
    const x0 = Math.max(0, -x)
    const x1 = Math.min(c.ancho, this.ancho - x)
    for (let j = Math.max(desde, -y); j < Math.min(hasta, this.alto - y); j++) {
      const de = j * c.ancho
      const a = (y + j) * this.ancho + x
      for (let i = x0; i < x1; i++) {
        const v = c.datos[de + i]!
        if (v) this.datos[a + i] = v
      }
    }
  }

  /** Una fila de un solo color; se recorta a lo que quepa. */
  raya(x: number, y: number, largo: number, color: number): void {
    if (y < 0 || y >= this.alto) return
    const hasta = Math.min(this.ancho, x + largo)
    for (let i = Math.max(0, x); i < hasta; i++) this.datos[y * this.ancho + i] = color
  }
}

const muestra = new Uint8ClampedArray(4)
const muestraEntera = new Uint32Array(muestra.buffer)
/** El color como lo guarda `Capa`, sea cual sea el orden de los bytes del procesador. */
export function empaquetar(c: Rgb): number {
  muestra[0] = c[0]
  muestra[1] = c[1]
  muestra[2] = c[2]
  muestra[3] = 255
  return muestraEntera[0]!
}

/** Crea una capa píxel a píxel. `null` deja el píxel transparente. */
export function crearCapa(ancho: number, alto: number, color: (x: number, y: number) => Rgb | null): Capa {
  const capa = new Capa(ancho, alto)
  for (let y = 0; y < alto; y++)
    for (let x = 0; x < ancho; x++) {
      const c = color(x, y)
      if (c) capa.datos[y * ancho + x] = empaquetar(c)
    }
  return capa
}

export function aLienzo(capa: Capa): HTMLCanvasElement {
  const lienzo = document.createElement('canvas')
  lienzo.width = capa.ancho
  lienzo.height = capa.alto
  lienzo.getContext('2d')!.putImageData(capa.imagen, 0, 0)
  return lienzo
}
