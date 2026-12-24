import type { ModoFuego } from '../habitos/ayer'
import { hex, mezclar, Rejilla, umbral, type Rgb } from '../paisaje/rejilla'

/** Tamaño de cada fotograma, en píxeles de los del paisaje. */
export const ANCHO = 28
export const ALTO = 28
/** Fotogramas del bucle. */
export const CUADROS = 12

/** Colores comunes a las bases. */
const BASE = {
  o: '#2a1c22', // contorno
  m: '#5d3a2c', // madera
  n: '#8a5a3a',
  l: '#b98050',
  c: '#e3b98a', // corte del tronco
  r: '#4c4f66', // piedra
  s: '#71758e',
  t: '#a0a3b4',
  h: '#33384f', // hierro
  i: '#525a78',
  j: '#8089a8',
  d: '#8a5a1e', // oro
  e: '#d99a2b',
  f: '#ffdf7a',
  q: '#ff00ff', // hueco: el color lo pone el fuego
} as const
type Tinta = keyof typeof BASE
const TINTAS = Object.keys(BASE) as Tinta[]

/** Bases dibujadas a mano, centradas y apoyadas en el suelo. */
const BASES: readonly string[] = [
  // Sin racha: ramitas frías
  `
...n.....n..
.oonmo.omno.
onmmoooommno`,
  // 1: unas ramitas
  `
..n....n..
.omno.nmo.
ommmoommmo`,
  // 2: palos cruzados
  `
.nl........ln.
.omnl....lnmo.
..oomnllnmoo..
.lnnmmoommnnl.
.ooooo..ooooo.`,
  // 3: tres troncos
  `
..nl..........ln..
..omnl......lnmo..
.ooomnnl..lnnmooo.
occonmmnnnnmmnocco
ocnommmmmmmmmmonco
.oo.oooooooooo.oo.`,
  // 4: troncos dentro de un corro de piedras
  `
.....nl..........ln.....
.....omnl......lnmo.....
..ooooomnnl..lnnmooooo..
.osttoonmmnnnnmmnoottso.
osstsromosttttsomorsttso
orssrrosttssssttsorrssro
.oooo.orsssrrsssro.oooo.`,
  // 5: pira de troncos con piedras
  `
.....nl............ln.....
.....omnl........lnmo.....
......omnnl....lnnmo......
..oooooooooooooooooooooo..
.occnlllnnllllnnlllnncco..
.ocnnmmnnnmmmmnnnmmnnnco..
.oooooooooooooooooooooooo.
osttsorsttsoosttsorsttsro.
orssrrorssrrorssrrorssrro.
.oooo.oooooo.oooo..oooo...`,
  // 6: brasero de hierro
  `
ohhhhhhhhhhhhhhhhhhhhhho
ojjjiiiiiiiiiiiiiiiihhho
.oohhhhhhhhhhhhhhhhhhoo.
..oihqqhhqqhhqqhhqqhho..
..oihqqhhqqhhqqhhqqhho..
...oohhhhhhhhhhhhhhoo...
.....oojjiiiiiihhoo.....
....oio..oiiho..oiho....
...oio....oho....oiho...
..oio....oiiho....oiho..
..oo.....ooooo.....oo...`,
  // 7: pebetero de oro sobre piedra
  `
.oo....................oo.
offo..................oefo
oeffffffffffffffffffffffeo
.oeeedeeeedeeeedeeeedeeeo.
.oddfeddfeddffddefddefddo.
..odeeddeeddeeddeeddeeddo.
...oodeeeeeeeeeeeeeeddoo..
.....ooddddeeeedddddoo....
........odfffeedo.........
......oodeeeeeeddoo.......
.....osttttttttttsso......
....osttssssssssssrrso....
....oooooooooooooooooo....`,
]

interface Nivel {
  /** De fuera adentro. */
  colores: readonly [string, string, string, string]
  /** El fuego sale de un cuenco: no lame la base por delante. */
  cuenco?: true
  /** Fila del suelo de la llama, contando desde abajo. */
  pie: number
  /** Cada lengua: desvío del centro, alto, medio ancho y fase. */
  lenguas: readonly (readonly [dx: number, alto: number, radio: number, fase: number])[]
  chispas: number
}

const NIVELES: readonly Nivel[] = [
  { colores: ['#d9641e', '#f59a2c', '#ffcf5a', '#fff3c0'], pie: 2, lenguas: [[0, 8, 2.6, 0]], chispas: 0 },
  { colores: ['#d2521c', '#f5852a', '#ffbe48', '#fff0b0'], pie: 3, lenguas: [[-0.5, 12, 3.8, 0], [3, 7, 2.2, 0.4]], chispas: 0 },
  { colores: ['#c03a1c', '#f0652a', '#ffa83c', '#ffeb9c'], pie: 5, lenguas: [[0, 15, 5, 0], [-4.5, 9, 2.8, 0.35], [4.5, 10, 2.8, 0.7]], chispas: 1 },
  { colores: ['#a3232c', '#e4413a', '#ff8d45', '#ffe08a'], pie: 6, lenguas: [[0, 18, 5.6, 0], [-5.5, 11, 3.2, 0.3], [5.5, 13, 3.2, 0.65]], chispas: 2 },
  { colores: ['#9a1f55', '#e23f78', '#ff8f7a', '#ffe9b8'], pie: 9, lenguas: [[0, 18, 6, 0], [-6.5, 12, 3.4, 0.3], [6.5, 13, 3.4, 0.6], [-3, 15, 3, 0.8]], chispas: 3 },
  { colores: ['#0f6b5c', '#22b07c', '#8fe08a', '#f6ffd0'], cuenco: true, pie: 9, lenguas: [[0, 18, 6.4, 0], [-7, 12, 3.6, 0.3], [7, 13, 3.6, 0.6], [3.5, 15, 3, 0.85]], chispas: 4 },
  { colores: ['#2348b8', '#2f8fe8', '#83dcff', '#ffffff'], cuenco: true, pie: 11, lenguas: [[0, 17, 7, 0], [-7.5, 12, 3.8, 0.3], [7.5, 13, 3.8, 0.6], [-3.5, 15, 3.2, 0.8], [4, 14, 3, 0.15]], chispas: 5 },
]

const DOS_PI = Math.PI * 2

/** Calor de 0 a 1 en un punto; por encima de 0 hay llama. `t` va de 0 a 1 y el bucle cierra solo. */
function calor(n: Nivel, x: number, y: number, t: number): number {
  let maximo = 0
  for (const [i, [dx, alto, radio, fase]] of n.lenguas.entries()) {
    const f = DOS_PI * (t + fase)
    // Cada lengua crece y encoge un poco, y se mece más cuanto más arriba.
    const largo = alto * (1 + 0.1 * Math.sin(f) + 0.05 * Math.sin(2 * f + 1))
    const u = y / largo
    if (u < 0 || u > 1) continue
    const vaiven = u ** 1.4 * (radio * 0.42) * Math.sin(f - u * 4.2) + u * radio * 0.12 * Math.sin(2 * f + 2)
    // Gota: estrecha al pie, ancha en el primer tercio y en punta arriba.
    const forma = u < 0.28 ? 0.72 + 0.28 * Math.sin((u / 0.28) * (Math.PI / 2)) : Math.cos(((u - 0.28) / 0.72) * (Math.PI / 2)) ** 0.85
    const ancho = radio * forma
    const lejos = Math.abs(x - dx - vaiven)
    if (lejos > ancho) continue
    // Solo la lengua central llega al color más claro: si no, el conjunto se ve a rayas.
    maximo = Math.max(maximo, (1 - (lejos / (ancho + 0.6)) ** 1.5) * (1 - 0.7 * u) * (i === 0 ? 1 : 0.62) + 0.02)
  }
  return maximo
}

/** Una posición por chispa, repetible: sube, se aparta y se apaga. */
function chispa(n: Nivel, i: number, t: number): { x: number; y: number; viva: number } {
  const fase = (i * 0.381 + 0.1) % 1
  const v = (t + fase) % 1
  const lado = i % 2 ? 1 : -1
  const techo = n.lenguas[0]![1]
  return { x: lado * (2 + ((i * 2.7) % 5)) + Math.sin(DOS_PI * (v + fase)) * 1.4, y: techo * (0.45 + 0.75 * v), viva: 1 - v }
}

/** Humo al apagarse: un hilo que sube y se deshace. */
const HUMO = ['#6d7088', '#4b4f69', '#34384f']
const ASCUAS = ['#ff9a4a', '#e0532c', '#8f2f2a']

/** El mismo dibujo en azul grisáceo, según lo claro que era cada color. */
function congelar([r, g, b]: Rgb): Rgb {
  const claro = (r * 0.3 + g * 0.59 + b * 0.11) / 255
  return mezclar([38, 44, 66], [186, 199, 219], claro)
}

/** Un lienzo mayor, para las animaciones: `x`, `y` es la esquina del fuego de siempre. */
export interface Marco {
  ancho: number
  alto: number
  x: number
  y: number
}
const JUSTO: Marco = { ancho: ANCHO, alto: ALTO, x: 0, y: 0 }

interface Como {
  /** Lo crecida que está la llama: 0 es apagada y 1, la de siempre. */
  fuerza?: number
  /** Cuánto humo sale, de 0 a 1. */
  humo?: number
  marco?: Marco
}

/** La misma llama, más baja o más alta. Con fuerza 1 no cambia nada. */
const crecida = (n: Nivel, f: number): Nivel =>
  f === 1 ? n : { ...n, lenguas: n.lenguas.map(([dx, alto, radio, fase]) => [dx * Math.min(1, 0.4 + 0.6 * f), alto * f, radio * (f < 1 ? 0.45 + 0.55 * f : 1 + (f - 1) * 0.25), fase] as const) }

/** Fila del suelo de la llama y colores de cada nivel, de fuera adentro. */
export const pieDeLlama = (nivel: number): number => ALTO - (NIVELES[nivel - 1]?.pie ?? 2)
export const coloresDe = (nivel: number): Nivel['colores'] => NIVELES[Math.max(1, nivel) - 1]!.colores

/**
 * Un fotograma, en índices de color, y su paleta. `nivel` va de 0 (sin racha) a 7.
 * Apagado se quedan la base, las ascuas y el humo: se reconoce el nivel que espera.
 */
export function dibujarFuego(
  nivel: number, modo: ModoFuego, cuadro: number,
  { fuerza = modo === 'apagado' ? 0 : 1, humo = modo === 'apagado' ? 1 : 0, marco = JUSTO }: Como = {},
): { rejilla: Rejilla; paleta: (Rgb | null)[] } {
  const encendido = fuerza > 0.12
  const r = new Rejilla(marco.ancho, marco.alto)
  const punto = (x: number, y: number, c: number) => r.punto(x + marco.x, y + marco.y, c)
  const leer = (x: number, y: number) => r.leer(x + marco.x, y + marco.y)
  const base = NIVELES[nivel - 1]
  const n = base && crecida(base, fuerza)
  const extra = n ? [...n.colores, ...HUMO, ...ASCUAS] : []
  const paleta = [null, ...[...TINTAS.map((t) => BASE[t]), ...extra].map(hex)]
  const [C1, C2, C3, C4, H] = [1, 2, 3, 4, 5].map((i) => TINTAS.length + i) as [number, number, number, number, number]
  const A = H + HUMO.length
  const cx = ANCHO / 2 - 0.5
  const t = cuadro / CUADROS

  const filas = BASES[nivel]!.trim().split('\n')
  const ancho = Math.max(...filas.map((f) => f.length))
  const x0 = Math.floor((ANCHO - ancho) / 2)
  const y0 = ALTO - filas.length

  if (n && encendido) {
    const suelo = ALTO - n.pie
    for (let y = -marco.y; y <= suelo; y++)
      for (let x = 0; x < ANCHO; x++) {
        const c = calor(n, x - cx, suelo - y, t)
        if (c > 0) punto(x, y, c > 0.76 ? C4 : c > 0.52 ? C3 : c > 0.24 ? C2 : C1)
      }
    if (fuerza > 0.7) for (let i = 0; i < n.chispas; i++) {
      const s = chispa(n, i, t)
      const [x, y] = [Math.round(cx + s.x), Math.round(suelo - s.y)]
      if (s.viva > 0.12 && leer(x, y) !== C2 && leer(x, y) !== C1) punto(x, y, s.viva > 0.6 ? C3 : s.viva > 0.35 ? C2 : C1)
    }
  }

  filas.forEach((fila, j) => {
    for (let i = 0; i < fila.length; i++) {
      const c = fila[i]!
      const hueco = !n || fuerza < 0.3 ? A + 2 : (i + j + cuadro) % 5 < 2 ? C3 : C2
      if (c !== '.') punto(x0 + i, y0 + j, c === 'q' ? hueco : TINTAS.indexOf(c as Tinta) + 1)
    }
  })

  if (n && encendido && !n.cuenco) {
    // La llama lame por delante la madera: así nace de ella y no de detrás.
    const suelo = ALTO - n.pie
    for (let y = suelo - 1; y < Math.min(ALTO - 1, suelo + 2); y++)
      for (let x = 0; x < ANCHO; x++) {
        const c = calor({ ...n, lenguas: n.lenguas.map(([dx, alto, radio, f]) => [dx, alto, radio * 0.62, f] as const) }, x - cx, suelo + 2 - y, t)
        if (c > 0.3 && umbral(x + cuadro, y) > 0.35) punto(x, y, c > 0.7 ? C4 : c > 0.5 ? C3 : C2)
      }
  }
  if (base && !encendido) {
    const suelo = ALTO - base.pie
    const medio = Math.max(2, Math.round(base.lenguas[0]![2]))
    for (let x = -medio; x <= medio; x++) {
      const brillo = 0.5 + 0.5 * Math.sin(DOS_PI * (t + x * 0.37))
      if ((x + medio) % 2 === 0) punto(cx + x + 0.5, suelo, A + (brillo > 0.75 ? 0 : brillo > 0.35 ? 1 : 2))
    }
    const alto = 6 + nivel
    for (let i = 0; i < alto * humo; i++) {
      const u = i / alto
      if (umbral(i, (cuadro >> 1) + 1) < u * 0.75) continue
      const x = Math.sin(DOS_PI * (t - u * 1.1)) * (0.6 + u * 1.8)
      punto(cx + x + 0.5, suelo - 2 - i, H + Math.min(2, Math.floor(u * 3)))
    }
  }
  return { rejilla: r, paleta: modo === 'pausa' ? paleta.map((c) => c && congelar(c)) : paleta }
}
