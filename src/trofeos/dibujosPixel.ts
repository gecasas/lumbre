/**
 * Los cinco trofeos en pixel art, en dos tamaños: 20×20 para las listas y 40×40 para verlos de cerca. No es el mismo
 * dibujo agrandado: el grande tiene detalles que en el pequeño serían ruido. La silueta basta para distinguirlos: copa
 * lisa, copa con asas, copa con estrella y peana, diamante con laurel, y rubí con corona y alas.
 */
import type { Rareza } from './rareza'

/** Los tonos salen de variables de `trofeos.css`. */
export const TONOS = { b: 'borde', s: 'sombra', m: 'medio', l: 'luz', w: 'brillo', S: 'base-sombra', M: 'base-medio', L: 'base-luz', p: 'peana', P: 'peana-luz', v: 'hoja', V: 'hoja-luz' } as const
export type Tono = keyof typeof TONOS

type Punto = (x: number, y: number, t: Tono) => void
type Xy = readonly [number, number]
const METAL = ['s', 'm', 'l', 'w'] as const
const BASE = ['S', 'M', 'L', 'w'] as const

function lienzo(lado: number, pintar: (p: Punto, medio: number) => void): readonly string[] {
  const filas = Array.from({ length: lado }, () => Array<string>(lado).fill('.'))
  pintar((x, y, t) => { const f = filas[Math.round(y)]; if (f && Math.round(x) >= 0 && Math.round(x) < lado) f[Math.round(x)] = t }, (lado - 1) / 2)
  const hay = (x: number, y: number) => (filas[y]?.[x] ?? '.') !== '.'
  return filas.map((f, y) => f.map((c, x) => (c === '.' && (hay(x - 1, y) || hay(x + 1, y) || hay(x, y - 1) || hay(x, y + 1)) ? 'b' : c)).join(''))
}
/** Una pieza torneada: medio ancho de cada fila, con la luz a la izquierda. */
function torno(p: Punto, cx: number, y0: number, anchos: readonly number[], [s, m, l, w]: readonly [Tono, Tono, Tono, Tono] = METAL, reflejo = true): void {
  anchos.forEach((a, j) => {
    for (let x = -a; x <= a; x++) {
      const u = a ? x / a : 0
      p(cx + x, y0 + j, u > 0.45 ? s : u < -0.75 ? m : reflejo && a > 3 && u > -0.62 && u < -0.32 ? w : u < 0 ? l : m)
    }
  })
}
const raya = (p: Punto, [x0, y0]: Xy, [x1, y1]: Xy, t: Tono) => { const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2; for (let k = 0; k <= n; k++) p(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, t) }
/** Dos asas iguales, la de la derecha en sombra. */
function asas(p: Punto, cx: number, cy: number, fuera: number, rx: number, ry: number, grueso: number): void {
  for (const lado of [-1, 1]) for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const d = Math.hypot(x / rx, y / ry)
    if (d <= 1.04 && Math.hypot(x / (rx - grueso), y / (ry - grueso)) > 1) p(cx + lado * fuera + x, cy + y, lado < 0 ? (y < 0 ? 'l' : 'm') : y < 0 ? 'm' : 's')
  }
}
function estrella(p: Punto, cx: number, cy: number, r: number, claro: Tono, oscuro: Tono): void {
  const vertices = Array.from({ length: 10 }, (_, i): Xy => { const [d, a] = [i % 2 ? r * 0.46 : r, (i * Math.PI) / 5]; return [cx + d * Math.sin(a), cy - d * Math.cos(a)] })
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (dentro(x, y, vertices)) p(x, y, x <= cx ? claro : oscuro)
}
function dentro(x: number, y: number, v: readonly Xy[]): boolean {
  let si = false
  v.forEach(([ax, ay], i) => { const [bx, by] = v[(i + 1) % v.length]!; if (ay > y !== by > y && x <= ((bx - ax) * (y - ay)) / (by - ay) + ax + 0.01) si = !si })
  return si
}
function forma(p: Punto, v: readonly Xy[], t: Tono): void {
  const [xs, ys] = [v.map((c) => c[0]), v.map((c) => c[1])]
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) if (dentro(x, y, v)) p(x, y, t)
}
const caja = (p: Punto, x: number, y: number, ancho: number, alto: number, t: Tono) => { for (let j = 0; j < alto; j++) for (let i = 0; i < ancho; i++) p(x + i, y + j, t) }
/** Una peana de madera o de piedra: el canto de arriba, más claro. */
const peana = (p: Punto, cx: number, y: number, medio: number, alto: number) => { caja(p, cx - medio, y, medio * 2 + 1, alto, 'p'); caja(p, cx - medio, y, medio * 2 + 1, 1, 'P') }
/** Una piedra tallada, faceta a faceta. */
function piedra(p: Punto, cx: number, y: number, ancho: number, corona: number, fondo: number): void {
  const [mesa, filo, punta] = [ancho * 0.56, y + corona, y + corona + fondo]
  forma(p, [[cx - mesa, y], [cx + mesa, y], [cx + ancho, filo], [cx, punta], [cx - ancho, filo]], 'm')
  forma(p, [[cx - mesa, y], [cx - ancho, filo], [cx - ancho * 0.4, filo]], 'l')
  forma(p, [[cx - mesa, y], [cx - ancho * 0.4, filo], [cx, y]], 'w')
  forma(p, [[cx + mesa, y], [cx + ancho, filo], [cx + ancho * 0.4, filo]], 's')
  forma(p, [[cx - ancho, filo], [cx - ancho * 0.4, filo], [cx, punta]], 'l')
  forma(p, [[cx + ancho * 0.4, filo], [cx + ancho, filo], [cx, punta]], 's')
  raya(p, [cx - ancho, filo], [cx + ancho, filo], 'w')
}

const grande: Record<Rareza, readonly string[]> = {
  bronce: lienzo(41, (p, c) => {
    torno(p, c, 8, [9, 9])
    torno(p, c, 10, [8, 8, 8, 8, 8, 7, 7, 6, 5, 4, 3])
    torno(p, c, 21, [2, 1, 1, 1, 1, 2, 3], METAL, false)
    torno(p, c, 28, [6, 8, 8])
    raya(p, [c - 8, 15], [c + 7, 15], 's')
  }),
  plata: lienzo(41, (p, c) => {
    asas(p, c, 12, 11, 5, 6, 2)
    torno(p, c, 4, [11, 11])
    torno(p, c, 6, [10, 10, 10, 10, 10, 10, 9, 9, 8, 7, 6, 4])
    // Una cinta grabada.
    for (let x = -9; x <= 9; x++) p(c + x, 9, x % 3 === 0 ? 'w' : 's')
    for (let x = -9; x <= 9; x++) p(c + x, 13, 's')
    torno(p, c, 18, [2, 2, 4, 2, 1, 1, 2, 3], METAL, false)
    torno(p, c, 26, [7, 9, 9])
    peana(p, c, 29, 10, 4)
  }),
  oro: lienzo(41, (p, c) => {
    asas(p, c, 14, 12, 6, 6, 2)
    for (const s of [-1, 1]) { raya(p, [c + s * 13, 20], [c + s * 8, 22], s < 0 ? 'm' : 's'); p(c + s * 18, 7, 'l'); p(c + s * 17, 8, 'm') }
    torno(p, c, 9, [12, 12])
    torno(p, c, 11, [11, 11, 11, 11, 11, 10, 10, 9, 8, 7, 5, 4])
    estrella(p, c, 15.5, 5, 'w', 'l')
    ;['....l....', '...lll...', '...llm...', 'lllllmmmm', '.lllllmm.', '..llmmm..', '..lllmm..', '.ll...mm.'].forEach((f, y) => [...f].forEach((t, x) => t !== '.' && p(c - 4 + x, y, t as Tono)))
    torno(p, c, 23, [2, 4, 5, 2, 1, 2, 3], METAL, false)
    torno(p, c, 30, [7, 9])
    peana(p, c, 32, 11, 3)
    peana(p, c, 35, 14, 4)
    caja(p, c - 5, 36, 11, 2, 'l')
    caja(p, c - 3, 36, 7, 1, 's')
  }),
  diamante: lienzo(41, (p, c) => {
    // Laurel: dos ramas que abrazan la piedra.
    for (const s of [-1, 1]) {
      for (let k = 0; k <= 20; k++) { const a = 0.15 + (k / 20) * 1.75; p(c + s * Math.sin(a) * 17.5, 15 + Math.cos(a) * 16, 'v') }
      for (let k = 0; k < 7; k++) {
        const a = 0.35 + k * 0.25
        const [x, y] = [c + s * Math.sin(a) * 17.5, 15 + Math.cos(a) * 16]
        for (const [dx, dy, t] of [[0, 0, 'V'], [1, -1, 'V'], [1, 0, 'v'], [2, -1, 'v'], [2, -2, 'V'], [-1, -2, 'V'], [-2, -3, 'V'], [-2, -2, 'v'], [-1, -1, 'v']] as const) p(x + s * dx, y + dy, t)
      }
    }
    // Las garras que la sujetan.
    torno(p, c, 22, [3, 3, 2, 2, 4, 2, 2, 3, 4], BASE, false)
    for (const s of [-1, 1]) { raya(p, [c + s * 3, 23], [c + s * 8, 17], s < 0 ? 'L' : 'S'); raya(p, [c + s * 4, 23], [c + s * 9, 17], s < 0 ? 'M' : 'S') }
    piedra(p, c, 3, 12, 5, 14)
    torno(p, c, 31, [8, 10], BASE)
    peana(p, c, 33, 11, 3)
    peana(p, c, 36, 14, 4)
    for (const x of [-9, 0, 9]) { p(c + x, 37, 'w'); p(c + x, 38, 'm') }
    for (const [x, y] of [[-15, 3], [15, 1]] as const) { raya(p, [c + x - 1, y], [c + x + 1, y], 'w'); raya(p, [c + x, y - 1], [c + x, y + 1], 'w') }
  }),
  rubi: lienzo(41, (p, c) => {
    // Alas de tres órdenes de plumas.
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
      const [x0, y0] = [c + s * 7, 15 + k * 1.6]
      const [x1, y1] = [c + s * (20 - k * 1.9), 3 + k * 4]
      const t: Tono = s < 0 ? (k % 2 ? 'M' : 'L') : k % 2 ? 'S' : 'M'
      for (let g = 0; g < 3; g++) raya(p, [x0, y0 + g], [x1, y1 + g * 0.6], g === 2 ? (s < 0 ? 'S' : 'S') : t)
      p(x1, y1, 'w')
    }
    torno(p, c, 25, [5, 4, 3, 2, 4, 2, 3], BASE, false)
    piedra(p, c, 10, 9.4, 4, 13)
    p(c - 4, 11, 'w'); p(c - 3, 11, 'w'); p(c - 5, 12, 'w')
    // La corona, con su rubí y sus perlas.
    caja(p, c - 7, 6, 15, 3, 'M')
    caja(p, c - 7, 8, 15, 1, 'S')
    for (const [x, y] of [[-7, 2], [-3, 3], [0, 0], [3, 3], [7, 2]] as const) { raya(p, [c + x, y + 1], [c + x, 6], 'L'); if (x) raya(p, [c + x - Math.sign(x), y + 3], [c + x - Math.sign(x), 6], 'M'); else { raya(p, [c - 1, 3], [c - 1, 6], 'L'); raya(p, [c + 1, 3], [c + 1, 6], 'M') } p(c + x, y, 'w') }
    for (const x of [-5, 0, 5]) { p(c + x, 7, 'm'); p(c + x, 6, 'l') }
    // La peana, con llamas grabadas y tres rubíes.
    torno(p, c, 32, [7, 10], BASE)
    peana(p, c, 34, 12, 3)
    caja(p, c - 12, 36, 25, 1, 'M')
    peana(p, c, 37, 16, 4)
    for (const x of [-10, 0, 10]) { caja(p, c + x - 1, 38, 3, 2, 'm'); p(c + x - 1, 38, 'w'); p(c + x + 1, 39, 's') }
    for (const x of [-5, 5]) caja(p, c + x - 1, 38, 3, 1, 'L')
  }),
}

/** De 21 de lado. En pequeño manda la silueta. */
const pequeno: Record<Rareza, readonly string[]> = {
  bronce: lienzo(21, (p, c) => {
    torno(p, c, 3, [5, 5, 5, 5, 4, 4, 3, 2])
    torno(p, c, 11, [1, 0, 0, 1], METAL, false)
    torno(p, c, 15, [3, 4], METAL, false)
  }),
  plata: lienzo(21, (p, c) => {
    asas(p, c, 6, 6, 3, 3, 1.2)
    torno(p, c, 2, [5, 5, 5, 5, 5, 4, 4, 3])
    torno(p, c, 10, [1, 2, 0, 1], METAL, false)
    torno(p, c, 14, [3, 4], METAL, false)
    peana(p, c, 16, 5, 2)
  }),
  oro: lienzo(21, (p, c) => {
    asas(p, c, 8, 7, 3, 3, 1.2)
    torno(p, c, 5, [6, 5, 5, 5, 5, 4, 3])
    for (const [x, y] of [[0, 0], [-1, 1], [0, 1], [1, 1], [-3, 2], [-2, 2], [-1, 2], [0, 2], [1, 2], [2, 2], [3, 2], [-1, 3], [0, 3], [1, 3], [-2, 4], [2, 4]] as const) p(c + x, y, x <= 0 ? 'l' : 'm')
    torno(p, c, 12, [1, 2, 1], METAL, false)
    peana(p, c, 15, 5, 2)
    peana(p, c, 17, 7, 3)
    caja(p, c - 2, 18, 5, 1, 'l')
  }),
  diamante: lienzo(21, (p, c) => {
    for (const s of [-1, 1]) for (const [x, y] of [[9, 3], [9, 5], [9, 7], [8, 9], [8, 11], [6, 13]] as const) { p(c + s * x, y, 'V'); p(c + s * x, y + 1, 'v'); p(c + s * (x - 1), y + 1, 'v') }
    piedra(p, c, 1, 7, 3, 8)
    torno(p, c, 12, [1, 0, 0], BASE, false)
    for (const s of [-1, 1]) raya(p, [c + s, 13], [c + s * 3, 10], s < 0 ? 'L' : 'S')
    torno(p, c, 15, [3], BASE, false)
    peana(p, c, 16, 5, 2)
    peana(p, c, 18, 7, 2)
  }),
  rubi: lienzo(21, (p, c) => {
    for (const s of [-1, 1]) for (const [x, y, x1, y1, t] of [[4, 8, 9, 2, 'L'], [4, 9, 9, 5, 'M'], [4, 10, 8, 8, 'L'], [4, 11, 7, 10, 'M']] as const) raya(p, [c + s * x, y], [c + s * x1, y1], s < 0 ? t : t === 'L' ? 'M' : 'S')
    piedra(p, c, 5, 4.6, 2, 6)
    caja(p, c - 3, 3, 7, 2, 'M')
    for (const [x, y] of [[-3, 1], [0, 0], [3, 1]] as const) raya(p, [c + x, y], [c + x, 3], 'L')
    p(c, 4, 'm')
    torno(p, c, 14, [1, 1, 3], BASE, false)
    peana(p, c, 17, 5, 1)
    caja(p, c - 5, 18, 11, 1, 'M')
    peana(p, c, 19, 7, 2)
    p(c, 20, 'm')
  }),
}
export const PIXEL = { grande, pequeno }
