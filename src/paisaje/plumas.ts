/** Plumas y alas dibujadas por fórmula: se abren y baten en cualquier postura sin guardar cada una. */
import type { Dibujo } from './dibujos'
import { hex, type Rgb } from './rejilla'

/** Pinta un píxel de un color `#rrggbb`. Quien lo da decide si le pone la luz de la hora. */
export type Punto = (x: number, y: number, color: string) => void
/** Borde, cuerpo y nervio. */
export type Tonos = readonly [string, string, string]

/** Una pluma desde su raíz. `curva` la va girando hacia la punta. */
export function pluma(p: Punto, x: number, y: number, angulo: number, largo: number, grueso: number, [borde, medio, claro]: Tonos, curva = 0): void {
  for (const pasada of [1, 0]) {
    let [px, py] = [x, y]
    for (let s = 0; s <= largo + pasada * 0.6; s += 0.5) {
      const u = Math.min(1, s / largo)
      const a = angulo + curva * u
      px += Math.cos(a) * 0.5
      py += Math.sin(a) * 0.5
      // Estrecha en la raíz, ancha pasada la mitad y redonda en la punta.
      const r = grueso * (0.45 + 0.55 * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.5)) * Math.sqrt(Math.max(0, 1 - Math.max(0, u - 0.75) ** 2 * 14)) + pasada * 0.9
      for (let j = -r; j <= r; j += 0.5) p(px - Math.sin(a) * j, py + Math.cos(a) * j, pasada ? borde : Math.abs(j) < 0.3 && u > 0.15 && u < 0.85 ? claro : medio)
    }
  }
}

export interface Ala {
  largo: number
  /** De -1, abajo del todo, a 1, arriba. */
  alza: number
  /** 1 si mira a la derecha: las plumas quedan hacia atrás. */
  mira: 1 | -1
  plumas: number
  grueso: number
  tonos: Tonos
  /** Las plumas cortas que cubren el brazo. */
  cobertoras: Tonos
}

/** Un ala vista de lado, desde el hombro. */
export function ala(p: Punto, x: number, y: number, { largo, alza, mira, plumas, grueso, tonos, cobertoras }: Ala): void {
  const haciaAtras = (a: number) => (mira === 1 ? a : Math.PI - a)
  const brazo = Math.PI + alza * 1.2
  // A media altura el ala viene hacia quien mira: se ve más corta.
  const visto = 0.72 + 0.28 * Math.abs(alza)
  const [bx, by] = [Math.cos(brazo) * largo * 0.62 * visto * mira, Math.sin(brazo) * largo * 0.62 * visto]
  // Las de junto al cuerpo, cortas; las de la punta, largas y separadas como dedos.
  const abanico = (n: number, mide: number, ancho: number, colores: Tonos) => {
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1)
      pluma(p, x + bx * (0.1 + 0.9 * u), y + by * (0.1 + 0.9 * u), haciaAtras(Math.PI + alza * (0.1 + 1.2 * u)), mide * (0.55 + 0.45 * u) * visto, ancho, colores, -alza * 0.45 * mira * (1 - u * 0.6))
    }
  }
  abanico(plumas, largo * 0.6, grueso, tonos)
  abanico(plumas - 1, largo * 0.24, grueso, cobertoras)
}

const LETRAS = 'abcdefghijklmnopqrstuvwxyz'
/** Convierte lo pintado por fórmula en un dibujo, para el álbum. */
export function retratar(ancho: number, alto: number, pintar: (p: Punto) => void): Dibujo {
  const celdas = Array.from({ length: alto }, () => Array<string>(ancho).fill('.'))
  const letras = new Map<string, string>()
  pintar((x, y, color) => {
    if (!letras.has(color)) letras.set(color, LETRAS[letras.size]!)
    const fila = celdas[Math.round(y)]
    if (fila && Math.round(x) >= 0 && Math.round(x) < ancho) fila[Math.round(x)] = letras.get(color)!
  })
  const colores: Record<string, Rgb> = {}
  for (const [color, letra] of letras) colores[letra] = hex(color)
  return { ancho, alto, filas: celdas.map((f) => f.join('')), colores }
}

/** Pasa un dibujo de letras por el mismo pincel. */
export function estampar(p: Punto, d: { filas: readonly string[] }, colores: Readonly<Record<string, string>>, x: number, y: number): void {
  d.filas.forEach((fila, j) => {
    for (let i = 0; i < fila.length; i++) {
      const c = colores[fila[i]!]
      if (c) p(x + i, y + j, c)
    }
  })
}
