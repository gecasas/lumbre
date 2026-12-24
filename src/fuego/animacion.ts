/** Las animaciones de los fuegos, fotograma a fotograma. Se pintan sobre el dibujo de siempre, que no cambia. */
import type { Punto } from '../paisaje/plumas'
import { azar, Capa, empaquetar, hex, umbral } from '../paisaje/rejilla'
import type { Animacion } from './cuando'
import { ALTO, ANCHO, coloresDe, dibujarFuego, pieDeLlama, type Marco } from './dibujo'
import { fenixDeFrente, fenixVolando } from './fenix'

/** Sitio de sobra para las chispas y los fénix. El fuego de siempre va en `x`, `y`. */
export const MARCO: Marco = { ancho: 92, alto: 82, x: 32, y: 54 }
export const FPS = 24

const ENCENDER = [0, 12, 14, 18, 22, 28, 40, 48]
const NUEVO = [0, 0, 20, 24, 28, 34, 44, 48]
const APAGAR = [0, 9, 9, 10, 11, 12, 13, 14]
/** En fotogramas. Ninguna pasa de dos segundos. */
export const duracion = ({ escena, desde, hasta }: Pick<Animacion, 'escena' | 'desde' | 'hasta'>): number => (escena === 'encender' ? ENCENDER[hasta]! : escena === 'nuevo' ? NUEVO[hasta]! : APAGAR[desde]!)

type Tramos = readonly (readonly [u: number, fuerza: number])[]
/** Cómo crece la llama en cada nivel: sube más de la cuenta y se asienta. */
const LLAMA: readonly Tramos[] = [
  [],
  [[0.28, 0], [0.36, 0.3], [0.62, 1.15], [0.82, 0.94], [1, 1]],
  [[0.26, 0], [0.34, 0.5], [0.5, 1.28], [0.76, 0.92], [1, 1]],
  [[0.12, 0], [0.2, 0.4], [0.42, 1.6], [0.62, 1.5], [0.82, 0.9], [1, 1]],
  [[0.1, 0], [0.18, 0.3], [0.32, 1.4], [0.55, 1.1], [0.76, 0.93], [1, 1]],
  [[0.06, 0.2], [0.3, 0.45], [0.54, 0.55], [0.66, 1.5], [0.84, 0.93], [1, 1]],
  [[0.05, 0.3], [0.16, 1.3], [0.32, 0.95], [0.72, 0.95], [0.84, 1.15], [1, 1]],
  [[0.05, 0.3], [0.14, 1.25], [0.28, 0.95], [0.78, 0.95], [0.85, 1.45], [0.94, 0.96], [1, 1]],
]
function seguir(tramos: Tramos, u: number, inicio: number): number {
  let [a, va] = [0, inicio]
  for (const [b, vb] of tramos) {
    if (u <= b) return va + (vb - va) * Math.sin(((u - a) / (b - a || 1)) * (Math.PI / 2))
    ;[a, va] = [b, vb]
  }
  return va
}
const entre = (u: number, a: number, b: number) => Math.max(0, Math.min(1, (u - a) / (b - a)))
/** En un `nuevo`, cuándo acaba de recogerse el fuego viejo y nace el otro. */
const CAMBIO = 0.32

/** La fuerza de la llama en cada momento. `inicio` es la que había al empezar: así una animación sigue a otra sin saltos. */
export function fuerzaEn(a: Animacion, u: number, inicio: number): number {
  if (a.escena === 'apagar') return seguir([[0.18, inicio * 0.9], [0.62, 0.1], [0.7, 0], [1, 0]], u, inicio)
  if (a.escena === 'encender') return seguir(LLAMA[a.hasta]!, u, inicio)
  if (u < CAMBIO) return seguir([[0.12, 1.2], [CAMBIO, 0.35]], u, inicio)
  // El fuego nuevo ya no se apaga: crece desde la llama que ha quedado.
  return Math.max(0.35, seguir(LLAMA[a.hasta]!, (u - CAMBIO) / (1 - CAMBIO), 0.35))
}

const CX = MARCO.x + ANCHO / 2 - 0.5
const HUMO = ['#8a8ea6', '#6d7088', '#4b4f69', '#34384f']
const DOS_PI = Math.PI * 2

/** Brasas que saltan, caen y se apagan. `v` va de 0 a 1. */
function brasas(p: Punto, x: number, y: number, v: number, cuantas: number, lejos: number, colores: readonly string[], semilla: number, abajo = 14): void {
  if (v <= 0 || v >= 1) return
  const rnd = azar(semilla)
  for (let i = 0; i < cuantas; i++) {
    const a = (i / cuantas) * DOS_PI + rnd() * 0.5
    const [fuerza, aguanta] = [lejos * (0.55 + rnd() * 0.45), 0.6 + rnd() * 0.4]
    const w = v / aguanta
    if (w >= 1) continue
    const sale = 1 - (1 - w) ** 2
    const [bx, by] = [x + Math.cos(a) * fuerza * sale, y + Math.sin(a) * fuerza * 0.75 * sale - fuerza * 0.35 * sale + abajo * w * w]
    const color = colores[w < 0.3 ? 3 : w < 0.55 ? 2 : w < 0.8 ? 1 : 0]!
    p(bx, by, color)
    if (w < 0.55 && i % 2) p(bx + 1, by, color)
    if (w < 0.35) p(bx, by - 1, color)
  }
}

/** Un fogonazo: una estrella de rayos rectos que se abre y se vacía por dentro. */
function fogonazo(p: Punto, x: number, y: number, v: number, radio: number, colores: readonly string[], rayos = 8): void {
  if (v <= 0 || v >= 1) return
  const [dentro, fuera] = [radio * Math.max(0, v * 1.5 - 0.5), radio * Math.min(1, 0.35 + v * 1.3)]
  for (let i = 0; i < rayos; i++) {
    const a = (i / rayos) * DOS_PI + 0.2
    const largo = i % 2 ? 0.7 : 1
    for (let r = dentro; r < fuera * largo; r += 0.5) {
      const gordo = v < 0.5 && r < fuera * 0.45 ? 1 : 0
      for (let j = -gordo; j <= gordo; j++) p(x + Math.cos(a) * r - Math.sin(a) * j, y + Math.sin(a) * r + Math.cos(a) * j, colores[r < fuera * 0.4 ? 3 : r < fuera * 0.7 ? 2 : 1]!)
    }
  }
}

/** Un aro de fuego a ras de suelo, que se abre. `lado` pinta la mitad de detrás o la de delante. */
function aro(p: Punto, y: number, v: number, radio: number, colores: readonly string[], lado: -1 | 1): void {
  if (v <= 0 || v >= 1) return
  const r = radio * (1 - (1 - v) ** 2)
  for (let a = 0; a < DOS_PI; a += 0.04) {
    if (Math.sin(a) * lado < 0) continue
    const [x, z] = [CX + Math.cos(a) * r, y + Math.sin(a) * r * 0.28]
    if (umbral(Math.round(x), Math.round(z)) < 1.25 - v) p(x, z, colores[v < 0.4 ? 3 : v < 0.7 ? 2 : 1]!)
  }
}

/** Tres cintas de fuego que giran alrededor y se cierran sobre la hoguera. */
function remolino(p: Punto, suelo: number, v: number, colores: readonly string[], lado: -1 | 1): void {
  if (v <= 0 || v >= 1) return
  const cierra = 1 - entre(v, 0.45, 1) ** 1.6
  const nace = entre(v, 0, 0.3)
  for (let cinta = 0; cinta < 3; cinta++)
    for (let h = 0; h < nace; h += 0.012) {
      const a = DOS_PI * (h * 1.15 + v * 2.6 + cinta / 3)
      const fondo = Math.sin(a)
      if (fondo * lado < 0) continue
      const r = (7 + 15 * h) * (0.12 + 0.88 * cierra)
      const [x, y] = [CX + Math.cos(a) * r, suelo + 3 - h * 38 * (0.35 + 0.65 * cierra) + fondo * r * 0.22]
      const grueso = Math.round(2.4 * Math.sin(Math.min(1, h * 1.2 + 0.15) * Math.PI))
      for (let j = 0; j <= grueso; j++) if (umbral(Math.round(x), Math.round(y + j)) < 1.3 - h) p(x, y + j, colores[lado < 0 ? (j ? 0 : 1) : j === 0 ? 3 : j === 1 ? 2 : 1]!)
    }
}

/** Se detiene arriba y abajo, y pasa deprisa por el medio, donde el ala se ve de canto. */
const aleteo = (f: number) => Math.max(-0.8, Math.min(1, Math.sin(f) * 1.6 + 0.2))

/** Lo que rodea a la llama al encenderse. `capa` es -1 detrás del fuego y 1 delante. */
function alrededor(p: Punto, nivel: number, u: number, capa: -1 | 1): void {
  const c = coloresDe(nivel)
  const suelo = MARCO.y + pieDeLlama(nivel)
  const delante = capa === 1
  switch (nivel) {
    case 1: {
      // Una chispa que cae en arco y prende.
      if (!delante) return
      const v = u / 0.3
      if (v < 1) for (let k = 0; k < 4; k++) {
        const w = Math.max(0, v - k * 0.13)
        p(CX + 11 * (1 - w), suelo - 1 - Math.sin((0.35 + 0.65 * w) * Math.PI) * 15, c[3 - k]!)
      }
      fogonazo(p, CX, suelo - 1, entre(u, 0.26, 0.55), 6, c, 6)
      return brasas(p, CX, suelo - 2, entre(u, 0.32, 0.95), 5, 8, c, 3, 7)
    }
    case 2:
      if (!delante) return fogonazo(p, CX, suelo - 4, entre(u, 0.24, 0.62), 13, c)
      for (let i = 0; i < 5; i++) {
        const v = entre(u, i * 0.025, 0.26 + i * 0.01)
        if (v > 0 && v < 1) for (let k = 0; k < 3; k++) {
          const w = Math.max(0, v - k * 0.12)
          const lado = [-15, 14, -9, 17, 4][i]!
          p(CX + lado * (1 - w), suelo - 1 - Math.sin((0.3 + 0.7 * w) * Math.PI) * (10 + i * 2.5), c[3 - k]!)
        }
      }
      return brasas(p, CX, suelo - 4, entre(u, 0.3, 1), 9, 13, c, 5, 10)
    case 3:
      if (!delante) return aro(p, suelo + 2, entre(u, 0.2, 0.62), 16, c, -1)
      aro(p, suelo + 2, entre(u, 0.2, 0.62), 16, c, 1)
      // Pavesas que suben con la llamarada.
      for (let i = 0; i < 9; i++) {
        const v = entre(u, 0.22 + i * 0.03, 0.72 + i * 0.03)
        if (v > 0 && v < 1) p(CX + Math.sin(i * 2.4 + v * 5) * (3 + i * 0.8), suelo - 6 - v * 34, c[v < 0.4 ? 3 : v < 0.7 ? 2 : 1])
      }
      return
    case 4:
      if (!delante) {
        fogonazo(p, CX, suelo - 6, entre(u, 0.12, 0.44), 19, c, 12)
        return aro(p, suelo + 3, entre(u, 0.14, 0.6), 21, c, -1)
      }
      aro(p, suelo + 3, entre(u, 0.14, 0.6), 21, c, 1)
      brasas(p, CX, suelo - 6, entre(u, 0.14, 0.86), 24, 25, c, 11)
      return brasas(p, CX, suelo - 6, entre(u, 0.24, 1), 16, 17, c, 12)
    case 5:
      remolino(p, suelo, entre(u, 0, 0.62), c, capa)
      aro(p, suelo + 4, entre(u, 0.56, 0.94), 24, c, capa)
      if (delante) return brasas(p, CX, suelo - 8, entre(u, 0.56, 1), 22, 24, c, 21)
      return fogonazo(p, CX, suelo - 7, entre(u, 0.55, 0.82), 21, c, 12)
    case 6: {
      aro(p, suelo + 5, entre(u, 0.04, 0.34), 22, c, capa)
      // Sube plegado, abre las alas de golpe y se deshace en brasas.
      const [sube, abre, deshace] = [entre(u, 0.08, 0.36), entre(u, 0.3, 0.46), entre(u, 0.66, 0.86)]
      const y = suelo - 4 - 27 * (1 - (1 - sube) ** 2) - 2 * deshace
      if (!delante) {
        if (sube > 0 && deshace < 1) fenixDeFrente((a, b, color) => { if (umbral(Math.round(a), Math.round(b)) >= deshace) p(a, b, color) }, CX + 0.5, y, abre, u * 16, c)
        return fogonazo(p, CX, y, entre(u, 0.32, 0.5), 26, c, 12)
      }
      brasas(p, CX, y - 2, entre(u, 0.62, 1), 34, 27, c, 31, 24)
      return brasas(p, CX, y + 2, entre(u, 0.7, 1), 18, 15, c, 32, 22)
    }
    case 7: {
      aro(p, suelo + 6, entre(u, 0.02, 0.26), 22, c, capa)
      aro(p, suelo + 6, entre(u, 0.8, 1), 27, c, capa)
      // Sale del fuego, da la vuelta entera al pebetero y cae dentro.
      const camino = (v: number): readonly [number, number, number] => {
        if (v < 0.24) return [CX + Math.sin(entre(v, 0.04, 0.24) * Math.PI) * -6, suelo - 2 - 31 * Math.sin(entre(v, 0.04, 0.24) * (Math.PI / 2)), -1]
        const giro = entre(v, 0.24, 0.72)
        const a = Math.PI * (1 + 2 * giro)
        const cae = entre(v, 0.7, 0.82)
        return [CX - Math.sin(a) * 22, suelo - 24 + Math.cos(a) * 9 + 27 * cae ** 2, Math.cos(a)]
      }
      const v = u
      const hondo = camino(v)[2]
      if (v > 0.05 && v < 0.82 && (hondo > 0) === delante) {
        const acaba = entre(v, 0.76, 0.82)
        fenixVolando((a, b, color) => { if (umbral(Math.round(a), Math.round(b)) >= acaba) p(a, b, color) }, (k) => { const [a, b] = camino(Math.max(0.03, v - k * 0.018)); return [a, b] }, aleteo(u * 34), u * 30, c)
      }
      if (!delante) return fogonazo(p, CX, suelo - 6, entre(u, 0.79, 0.96), 27, c, 16)
      brasas(p, CX, suelo - 4, entre(u, 0.05, 0.4), 14, 16, c, 41)
      return brasas(p, CX, suelo - 8, entre(u, 0.8, 1), 34, 30, c, 42, 12)
    }
  }
}

const empaquetados = new Map<string, number>()
function color(c: string): number {
  let v = empaquetados.get(c)
  if (v === undefined) empaquetados.set(c, (v = empaquetar(hex(c))))
  return v
}

/**
 * Pinta en `capa` el fotograma `k`. `cuadro` es el del bucle de siempre: el último de la animación y el
 * primero del fuego quieto son el mismo dibujo.
 */
export function pintarAnimacion(capa: Capa, a: Animacion, k: number, cuadro: number, inicio: number): void {
  const u = Math.min(1, k / duracion(a))
  const p: Punto = (x, y, c) => {
    x = Math.round(x)
    y = Math.round(y)
    if (x >= 0 && y >= 0 && x < capa.ancho && y < capa.alto) capa.datos[y * capa.ancho + x] = color(c)
  }
  const fuerza = fuerzaEn(a, u, inicio)
  const nuevo = a.escena === 'nuevo'
  const despues = nuevo ? (u - CAMBIO) / (1 - CAMBIO) : u
  capa.datos.fill(0)
  if (a.escena !== 'apagar' && despues > 0) alrededor(p, a.hasta, despues, -1)

  // El fuego. Si cambia de nivel, la base nueva crece desde el suelo mientras la vieja se deshace.
  const cambia = a.desde === a.hasta ? 1 : nuevo ? entre(u, CAMBIO - 0.1, CAMBIO + 0.06) : a.escena === 'encender' ? entre(u, 0.05, 0.3) : entre(u, 0.55, 0.85)
  const humo = a.escena === 'apagar' ? entre(u, 0.6, 1) : 0
  const poner = (nivel: number, sale: (y: number, x: number) => boolean) => {
    const { rejilla, paleta } = dibujarFuego(nivel, 'encendido', cuadro, { fuerza: nivel ? fuerza : 0, humo, marco: MARCO })
    const tintas = paleta.map((c) => (c ? empaquetar(c) : 0))
    rejilla.celdas.forEach((celda, i) => {
      if (celda && sale(Math.floor(i / MARCO.ancho), i % MARCO.ancho)) capa.datos[i] = tintas[celda]!
    })
  }
  const crece = (y: number, x: number) => (MARCO.y + ALTO - y) / 20 + umbral(x, y) * 0.35 < cambia * 1.6
  if (cambia < 1) poner(a.desde, (y, x) => !crece(y, x))
  if (cambia > 0) poner(a.hasta, (y, x) => cambia >= 1 || crece(y, x))

  if (a.escena === 'apagar') {
    // Unas volutas que suben desde donde estaba la llama.
    const suelo = MARCO.y + pieDeLlama(a.desde)
    for (let i = 0; i < 2 + a.desde; i++) {
      const v = entre(u, 0.22 + i * 0.05, 0.75 + i * 0.03)
      if (v <= 0 || v >= 1) continue
      const [x, y, r] = [CX + Math.sin(i * 2.3 + v * 3) * (1.5 + a.desde * 0.7), suelo - 3 - v * (9 + a.desde * 2.4) - i, 1 + v * 1.8]
      for (let j = -r; j <= r; j++) for (let m = -r; m <= r; m++) if (m * m + j * j <= r * r && umbral(Math.round(x + m), Math.round(y + j)) > v * 0.95) p(x + m, y + j, HUMO[Math.min(3, Math.floor(v * 4))]!)
    }
    return
  }
  if (nuevo && u < CAMBIO + 0.08) {
    // El fuego viejo se recoge: sus brasas vuelven girando al centro.
    const c = coloresDe(a.desde)
    const v = entre(u, 0.02, CAMBIO)
    const suelo = MARCO.y + pieDeLlama(a.hasta) - 5
    for (let i = 0; i < 12 + a.hasta * 2; i++) {
      const w = Math.min(1, v * 1.15 - (i % 4) * 0.05)
      if (w <= 0 || w >= 1) continue
      const r = (15 + (i % 5) * 3) * (1 - w * w)
      for (let e = 0; e < 3; e++) p(CX + Math.cos(i * 2.4 + w * 3.4 - e * 0.13) * r, suelo + Math.sin(i * 2.4 + w * 3.4 - e * 0.13) * r * 0.72, c[3 - e]!)
    }
    const nucleo = entre(u, CAMBIO - 0.14, CAMBIO + 0.08)
    if (nucleo > 0 && nucleo < 1) for (let j = -5; j <= 5; j++) for (let m = -5; m <= 5; m++) if (Math.hypot(m, j) < 5 * Math.sin(nucleo * Math.PI)) p(CX + m, suelo + j, Math.hypot(m, j) < 3 ? '#ffffff' : coloresDe(a.hasta)[3])
  }
  if (despues > 0) alrededor(p, a.hasta, despues, 1)
}
