import { epocaForzada, estacionEn, type Epoca } from '../estacion'
import { azar, Rejilla, suerte } from '../rejilla'
import { M } from './paleta'

/** Ancho del mundo. La ventana enseña un trozo. */
export const MUNDO = 960
export const ALTO = 132
/**
 * Primera columna visible. Al ensanchar la ventana se gana sobre todo ciudad por la izquierda, para
 * que el sol del amanecer quede despejado del letrero.
 */
export const origenVisible = (ancho: number): number => {
  const origen = ancho < 427 ? 512 - ancho / 2 : 299 - (ancho - 427) * 0.65
  return Math.round(Math.max(0, Math.min(MUNDO - ancho, origen)))
}
/** Fila donde el muelle toca el agua. */
export const ORILLA = 98
/** Fila donde empieza el mar abierto, fuera del muelle. */
export const HORIZONTE = 93
const FIN_MUELLE = 742

const FIN_ESPIGON = 792
/** Centro de la luz de la Farola. */
export const LINTERNA = { x: 690, y: 50 }
/** Collados por los que se ve salir el sol: a los lados de la catedral. */
export const COLLADOS = [355, 484] as const

const campana = (x: number, centro: number, ancho: number) => Math.exp(-(((x - centro) / ancho) ** 2))
const monte = (x: number) => 98 - 45 * campana(x, 614, 47) - 25 * campana(x, 536, 38) - 1.2 * Math.sin(x / 5)

function sierras(r: Rejilla) {
  // Baja hacia el mar abierto, donde se pone el sol, y en los collados, por donde sale.
  const caida = (x: number) => Math.min(17, Math.max(0, x - 690) * 0.17) + COLLADOS.reduce((n, p) => n + 11 * campana(x, p, 24), 0)
  const lejos = (x: number) => 66 + 6 * Math.sin(x / 47) + 3 * Math.sin(x / 19 + 1) + caida(x)
  r.relieve(0, MUNDO, ORILLA, lejos, M.sierraLejos)
  const cerca = (x: number) => 79 + 5 * Math.sin(x / 38 + 2) + 2 * Math.sin(x / 11) + caida(x) * 0.6
  r.relieve(0, MUNDO, ORILLA, cerca, M.sierra)
  // Vaguadas: trazos cortos que bajan por las laderas.
  for (let x = 0; x < MUNDO; x += 7) {
    const y = Math.round(cerca(x)) + 2 + (x % 3)
    r.linea(x, y, x - 3, y + 5, M.sierraSombra)
    r.linea(x + 1, y + 1, x - 2, y + 5, M.sierraSombra)
  }
  // Molinos de viento en la cresta de atrás, muy lejos y del color de la calima.
  for (const [i, x] of [104, 115, 125, 302, 312, 728, 738, 747].entries()) {
    const y = Math.round(lejos(x))
    r.caja(x, y - 8, 1, 9, M.lejosClaro)
    for (const [a, b] of i % 2 ? [[0, -3], [-3, 2], [3, 2]] as const : [[0, 3], [-3, -2], [3, -2]] as const) r.linea(x, y - 8, x + a, y - 8 + b, M.lejosClaro)
  }
  // Un pueblo blanco en la ladera, con su iglesia, y una torre de vigía.
  for (const [centro, casas] of [[60, 9], [338, 6], [764, 7]] as const) {
    for (let i = 0; i < casas; i++) {
      const x = centro + i * 3 - Math.floor(casas * 1.5)
      const y = Math.round(cerca(x)) + 1 + Math.floor(suerte(i, centro) * 4)
      r.caja(x, y, 3, 2, M.lejosClaro)
      r.caja(x, y - 1, 3, 1, M.lejosOscuro)
      if (i % 2) r.punto(x + 1, y + 1, M.ventanaPronto)
    }
    const y = Math.round(cerca(centro))
    r.caja(centro, y - 5, 2, 6, M.lejosClaro)
    r.punto(centro, y - 6, M.lejosOscuro)
  }
  for (const x of [196, 700]) {
    const y = Math.round(cerca(x))
    r.caja(x, y - 4, 3, 5, M.sierraSombra)
    r.caja(x - 1, y - 5, 5, 1, M.sierraSombra)
  }
}

const FACHADAS = [M.cal, M.crema, M.ocre, M.salmon, M.cal, M.crema]

/** Las macetas de los balcones: pocas todo el año y llenas de flor en primavera. */
function flores(r: Rejilla, e: Epoca, x: number, y: number, ancho: number) {
  const cuales = [M.buganvilla, M.florRosa, M.florBlanca, M.copa]
  for (let i = x; i < x + ancho; i++) if (estacionEn(e, i, y) === 'primavera' && suerte(i, y + 3) < 0.8) r.punto(i, y, cuales[Math.floor(suerte(i, y) * 4)]!)
}

function casa(r: Rejilla, rnd: () => number, e: Epoca, x: number, base: number, w: number, h: number, lejos: boolean) {
  const fachada = lejos ? (rnd() < 0.6 ? M.lejosClaro : M.lejosOscuro) : FACHADAS[Math.floor(rnd() * FACHADAS.length)]!
  const y = base - h
  r.caja(x, y, w, h, fachada)
  if (lejos) {
    for (let j = y + 2; j < base - 1; j += 3)
      for (let i = x + 1; i < x + w - 1; i += 2) if (rnd() < 0.55) r.punto(i, j, rnd() < 0.3 ? M.ventanaPronto : M.lejosOscuro)
    return
  }
  r.caja(x, y, 1, h, M.calSombra)
  if (rnd() < 0.7) {
    r.caja(x - 1, y - 1, w + 1, 2, M.teja)
    r.caja(x, y - 2, w - 2, 1, M.teja)
    r.caja(x - 1, y, w + 1, 1, M.tejaSombra)
  } else {
    r.caja(x, y - 1, w, 1, M.calSombra)
    r.caja(x + 2, y - 3, 3, 2, M.calSombra)
  }
  for (let j = y + 3; j < base - 3; j += 5)
    for (let i = x + 2; i < x + w - 2; i += 4) {
      const q = rnd()
      r.caja(i, j, 2, 3, q < 0.35 ? M.ventanaPronto : q < 0.65 ? M.ventanaTarde : M.ventanaNunca)
      // Algún balcón con macetas.
      if (rnd() < 0.18) {
        r.caja(i - 1, j + 3, 4, 1, M.hierro)
        r.punto(i + Math.floor(rnd() * 2), j + 2, rnd() < 0.5 ? M.buganvilla : M.copa)
        flores(r, e, i - 1, j + 2, 4)
      } else if (suerte(i, j) < 0.3) flores(r, e, i, j + 3, 2)
    }
  // Portal a pie de calle.
  r.caja(x + 3 + Math.floor(rnd() * (w - 7)), base - 5, 3, 5, M.puerta)
}

function barrio(r: Rejilla, rnd: () => number, e: Epoca, desde: number, hasta: number, base: number, alto: readonly [number, number], lejos: boolean) {
  for (let x = desde; x < hasta; ) {
    const w = lejos ? 6 + Math.floor(rnd() * 8) : 11 + Math.floor(rnd() * 9)
    casa(r, rnd, e, x, base, w, Math.round(alto[0] + rnd() * (alto[1] - alto[0])), lejos)
    x += w + (rnd() < 0.15 ? 2 : 0)
  }
}

function gibralfaro(r: Rejilla, rnd: () => number) {
  r.relieve(470, 716, ORILLA, monte, M.pinar)
  for (let i = 0; i < 560; i++) {
    const x = 476 + rnd() * 232
    const y = monte(x) + 1 + rnd() * (ORILLA - monte(x))
    const c = rnd()
    // Copas de pino: redondas arriba, con la sombra debajo.
    if (c < 0.35) {
      r.caja(x, y, 4, 2, M.pinarSombra)
      r.caja(x, y - 1, 3, 1, M.pinarLuz)
    } else r.caja(x, y, 2, 1, c < 0.75 ? M.pinarSombra : M.pinarLuz)
  }
  // Castillo: más pequeño y apagado que la Alcazaba, porque queda detrás y arriba.
  for (let x = 582; x < 646; x++) {
    const y = Math.round(monte(x))
    r.caja(x, y - 3, 1, 5, M.muroAlto)
    if (x % 3) r.punto(x, y - 4, M.muroAltoLuz)
    r.punto(x, y + 2, M.muroAltoSombra)
  }
  for (const x of [581, 597, 612, 628, 642]) {
    const y = Math.round(monte(x + 2)) - 7
    r.caja(x, y, 5, 9, M.muroAlto)
    r.caja(x, y, 1, 9, M.muroAltoSombra)
    for (let i = 0; i < 5; i += 2) r.punto(x + i, y - 1, M.muroAltoLuz)
  }
  // Coracha: el pasillo amurallado que baja en zigzag hacia la Alcazaba.
  let previo = Math.round(monte(582))
  for (let x = 581; x > 552; x--) {
    const y = Math.max(previo, Math.round(monte(x)) + (Math.floor(x / 4) % 2))
    r.caja(x, y - 2, 1, 3, M.muroAlto)
    if (x % 3) r.punto(x, y - 3, M.muroAltoLuz)
    r.punto(x, y + 1, M.muroAltoSombra)
    previo = y
  }
}

function torre(r: Rejilla, x: number, y: number, w: number, h: number) {
  r.caja(x, y, w, h, M.ladrillo)
  r.caja(x, y, 2, h, M.ladrilloSombra)
  r.caja(x + w - 1, y, 1, h, M.ladrilloLuz)
  for (let i = 0; i < w; i += 2) r.punto(x + i, y - 1, M.ladrilloLuz)
  r.caja(x + Math.floor(w / 2), y + 3, 1, 2, M.piedraHonda)
}

function muralla(r: Rejilla, x0: number, x1: number, y: number, h: number) {
  r.caja(x0, y, x1 - x0, h, M.ladrillo)
  for (let x = x0; x < x1; x++) {
    if (x % 3) r.punto(x, y - 1, M.ladrilloLuz)
    r.punto(x, y + h - 1, M.ladrilloSombra)
    for (let j = 2; j < h - 1; j += 2) if ((x + j * 3) % 7 === 0) r.punto(x, y + j, M.ladrilloSombra)
  }
}

function cipres(r: Rejilla, x: number, base: number, h: number) {
  r.caja(x, base - h, 1, h, M.copaSombra)
  r.caja(x + 1, base - h + 1, 1, h - 1, M.copa)
  r.caja(x - 1, base - h + 3, 1, h - 4, M.copaSombra)
}

function mata(r: Rejilla, x: number, y: number, flor = false) {
  r.elipse(x, y, 3, 2, M.copaSombra)
  r.caja(x - 1, y - 2, 3, 1, M.copaLuz)
  if (flor) for (const i of [-2, 0, 2]) r.punto(x + i, y - (i ? 0 : 1), M.buganvilla)
}

function alcazaba(r: Rejilla) {
  // Recinto alto: palacio con arquería y torre del Homenaje.
  muralla(r, 500, 566, 67, 10)
  r.caja(512, 58, 30, 9, M.cal)
  r.caja(512, 58, 2, 9, M.calSombra)
  r.caja(510, 56, 34, 2, M.teja)
  r.caja(512, 55, 30, 1, M.teja)
  r.caja(510, 57, 34, 1, M.tejaSombra)
  for (let x = 515; x < 540; x += 5) {
    r.caja(x, 62, 3, 5, M.foco)
    r.punto(x + 1, 61, M.foco)
  }
  torre(r, 543, 47, 13, 30)
  r.caja(546, 54, 2, 4, M.foco)
  r.caja(551, 54, 2, 4, M.foco)
  torre(r, 499, 57, 10, 20)
  r.caja(503, 62, 2, 3, M.foco)
  cipres(r, 495, 78, 12)
  cipres(r, 560, 68, 10)
  cipres(r, 564, 69, 8)
  // Recinto medio, con jardines entre muros.
  for (const x of [510, 519, 529, 538]) mata(r, x, 76, x === 519 || x === 538)
  muralla(r, 484, 578, 78, 9)
  for (const x of [484, 512, 532, 571]) torre(r, x, 73, 9, 14)
  // Recinto bajo y puerta de entrada.
  for (const x of [482, 505, 527, 546, 563]) mata(r, x, 87, x === 527)
  muralla(r, 476, 586, 88, 8)
  for (const x of [476, 498, 542, 562, 578]) torre(r, x, 84, 9, 12)
  r.caja(516, 85, 13, 11, M.ladrillo)
  r.caja(516, 85, 2, 11, M.ladrilloSombra)
  for (let x = 516; x < 529; x += 2) r.punto(x, 84, M.ladrilloLuz)
  r.caja(520, 90, 5, 6, M.puerta)
  r.caja(521, 89, 3, 1, M.puerta)
  r.caja(519, 88, 7, 1, M.ladrilloLuz)
}

function catedral(r: Rejilla) {
  const x = 374
  const cuerpo = (cx: number, y: number, w: number, h: number) => {
    r.caja(cx, y, w, h, M.piedra)
    r.caja(cx, y, 3, h, M.piedraSombra)
    r.caja(cx + w - 2, y, 2, h, M.piedraLuz)
  }
  const cornisa = (cx: number, y: number, w: number) => {
    r.caja(cx, y, w, 1, M.piedraLuz)
    r.caja(cx, y + 1, w, 1, M.piedraHonda)
  }
  const arco = (cx: number, y: number, w: number, h: number, c: number = M.piedraHonda) => {
    r.caja(cx, y + 1, w, h - 1, c)
    r.caja(cx + 1, y, w - 2, 1, c)
  }
  // Nave y cabecera, a la derecha de la fachada.
  cuerpo(x + 48, 70, 46, 28)
  cornisa(x + 47, 69, 48)
  for (let i = 0; i < 5; i++) {
    const c = x + 52 + i * 9
    r.caja(c - 3, 66, 2, 32, M.piedraSombra)
    r.caja(c - 3, 63, 2, 3, M.piedraLuz)
    arco(c + 1, 73, 4, 9, M.foco)
    arco(c + 1, 86, 4, 7)
    r.elipse(c + 2, 68, 3, 3, M.piedraLuz)
    r.caja(c - 1, 69, 7, 1, M.piedraSombra)
  }
  r.elipse(x + 94, 90, 9, 14, M.piedra)
  r.caja(x + 85, 98, 20, 8, 0)
  for (const c of [x + 93, x + 98]) arco(c, 82, 3, 8, M.foco)
  // Cuerpo central con las tres portadas.
  cuerpo(x + 18, 62, 16, 36)
  cornisa(x + 17, 62, 18)
  r.elipse(x + 26, 70, 3, 3, M.piedraHonda)
  r.elipse(x + 26, 70, 2, 2, M.foco)
  cornisa(x + 18, 78, 16)
  arco(x + 22, 83, 8, 15)
  for (const c of [x + 21, x + 31]) r.caja(c, 65, 1, 13, M.piedraLuz)
  // Torre sur, inacabada: la Manquita.
  cuerpo(x + 33, 62, 18, 36)
  cornisa(x + 32, 61, 20)
  cornisa(x + 32, 79, 20)
  arco(x + 38, 66, 8, 11)
  arco(x + 38, 83, 8, 13)
  for (const c of [x + 34, x + 38, x + 45, x + 48]) r.caja(c, 58, 2, 3, M.piedraSombra)
  // Torre norte, completa.
  cuerpo(x, 61, 19, 37)
  cornisa(x - 1, 79, 21)
  cornisa(x - 1, 60, 21)
  arco(x + 5, 65, 9, 12)
  arco(x + 5, 83, 9, 13)
  cuerpo(x + 1, 44, 17, 16)
  cornisa(x, 43, 19)
  arco(x + 6, 47, 7, 11, M.foco)
  r.caja(x + 3, 46, 1, 13, M.piedraLuz)
  cuerpo(x + 3, 34, 13, 9)
  cornisa(x + 2, 33, 15)
  arco(x + 7, 36, 5, 7, M.foco)
  cuerpo(x + 5, 28, 9, 5)
  r.elipse(x + 9, 28, 4, 4, M.piedraSombra)
  // Linterna y cruz, con grosor suficiente para verse de día y de noche.
  r.caja(x + 8, 21, 3, 3, M.piedraLuz)
  r.caja(x + 9, 12, 1, 9, M.cruz)
  r.caja(x + 7, 14, 5, 1, M.cruz)
}

/** Palmera con altura, inclinación y copa propias. */
function palmera(r: Rejilla, rnd: () => number, x: number, base: number, h: number) {
  const caida = (rnd() - 0.5) * 7
  const cx = Math.round(x + caida)
  for (let i = 0; i < h; i++) r.punto(x + caida * (i / h) ** 2, base - i, i % 3 ? M.tronco : M.puerta)
  const cy = base - h
  const vuelo = 0.85 + rnd() * 0.35
  // Cada hoja sale hacia arriba y se dobla por su peso: [alcance, subida, caída].
  const hojas = [
    [-6, 1, 6, M.copaSombra], [6, 1, 6, M.copaSombra],
    [-6, 4, 6, M.copa], [6, 4, 6, M.copa],
    [-4, 6, 4, M.copaLuz], [4, 6, 4, M.copa],
    [-1, 5, 1, M.copaLuz], [2, 5, 1, M.copa],
  ] as const
  for (const [alcance, subida, peso, color] of hojas) {
    const torcida = (rnd() - 0.5) * 1.6
    let px = cx
    let py = cy
    for (let k = 1; k <= 4; k++) {
      const t = k / 4
      const nx = cx + (alcance + torcida) * vuelo * t
      const ny = cy - subida * t + peso * t * t
      r.linea(px, py, nx, ny, color)
      px = nx
      py = ny
    }
  }
  if (rnd() < 0.4) r.caja(cx, cy + 1, 2, 1, M.naranja)
}

/** Un árbol que cambia con el año. De aquí caen las hojas y los pétalos. */
export interface Copa { x: number; y: number; radio: number }

/** Los tres tonos de una copa en cada estación. En invierno no hay hojas. */
const FOLLAJE = {
  primavera: [M.jacarandaSombra, M.jacaranda, M.jacarandaLuz], verano: [M.copaSombra, M.copa, M.copaLuz], otono: [M.oroSombra, M.oro, M.oroLuz], invierno: null,
} as const

/** De hoja caduca: jacarandas en primavera, oro en otoño y solo ramas en invierno. */
function caduco(r: Rejilla, e: Epoca, x: number, base: number, radio: number, resiste: boolean) {
  const cy = Math.round(base - radio * 1.7)
  // Las ramas están siempre: se ven cuando falta la hoja.
  r.caja(x, cy, 1, base - cy, M.tronco)
  for (const [dx, dy] of [[-0.8, -0.5], [0.8, -0.6], [-0.4, -0.95], [0.45, -0.9], [0, -1]] as const) r.linea(x, cy + radio * 0.35, x + dx * radio, cy + dy * radio, M.tronco)
  for (const lado of [-1, 1]) r.linea(x + lado * radio * 0.5, cy - radio * 0.2, x + lado * radio, cy + radio * 0.1, M.tronco)
  for (let j = -radio; j <= radio; j++)
    for (let i = -Math.ceil(radio * 1.15); i <= radio * 1.15; i++) {
      if ((i / (radio * 1.15)) ** 2 + (j / radio) ** 2 > 1) continue
      const [px, py] = [x + i, cy + j]
      const cual = estacionEn(e, px, py)
      // Alguno conserva unas pocas hojas todo el invierno.
      const tonos = FOLLAJE[cual] ?? (resiste && suerte(px, py + 9) < 0.45 ? FOLLAJE.otono : null)
      // En otoño ya clarean, y en primavera asoma algún brote verde.
      if (!tonos || (cual === 'otono' && suerte(px + 4, py) < 0.12)) continue
      const dentro = ((i - 1) / (radio * 0.9)) ** 2 + ((j + 1) / (radio * 0.7)) ** 2 <= 1
      const n = suerte(px, py + 40)
      const luz = dentro && j < 0 && n < 0.45
      r.punto(px, py, cual === 'primavera' && n > 0.93 ? M.brote : cual === 'otono' && n > 0.8 ? M.cobre : tonos[luz ? 2 : dentro ? 1 : 0])
    }
}

/** Lo que ha caído alrededor: hojas en otoño y pétalos en primavera. */
function alfombra(r: Rejilla, e: Epoca, { x, radio }: Copa, base: number) {
  for (let i = -radio * 3; i <= radio * 3; i++) {
    const cerca = 1 - Math.abs(i) / (radio * 3 + 1)
    const px = x + i
    const cual = estacionEn(e, px, base)
    if (cual !== 'otono' && cual !== 'primavera') continue
    const n = suerte(px, 5)
    const color = cual === 'primavera' ? (n < 0.5 ? M.jacaranda : M.jacarandaLuz) : [M.oro, M.cobre, M.oroSombra, M.oroLuz][Math.floor(n * 4)]!
    if (suerte(px, 1) < cerca * 1.5) r.punto(px, base + 1, color)
    // En otoño se amontonan al pie.
    if (cual === 'otono' && suerte(px, 2) < cerca * 1.3 - 0.35) r.punto(px, base, color)
    if (cual === 'otono' && Math.abs(i) < radio * 0.6 && suerte(px, 3) < 0.6) r.punto(px, base - 1, M.oro)
  }
}

function arbol(r: Rejilla, rnd: () => number, x: number, base: number, radio: number, fruta: boolean) {
  r.caja(x, base - radio, 1, radio, M.tronco)
  const cy = base - radio * 1.7
  r.elipse(x, cy, radio * 1.15, radio, M.copaSombra)
  r.elipse(x + 1, cy - 1, radio * 0.9, radio * 0.7, M.copa)
  for (let i = 0; i < radio * 3; i++) {
    const px = x + (rnd() - 0.4) * radio * 1.6
    const py = cy - rnd() * radio * 0.8
    if (r.leer(Math.round(px), Math.round(py)) === M.copa) r.punto(px, py, M.copaLuz)
  }
  if (fruta) for (let i = 0; i < 4; i++) r.punto(x + (rnd() - 0.5) * radio * 1.6, cy + (rnd() - 0.4) * radio, M.naranja)
}

function banco(r: Rejilla, x: number) {
  r.caja(x, 91, 7, 1, M.tronco)
  r.caja(x, 93, 7, 1, M.tronco)
  r.punto(x + 1, 94, M.hierro)
  r.punto(x + 5, 94, M.hierro)
}

function luminaria(r: Rejilla, x: number) {
  r.caja(x, 85, 1, 10, M.hierro)
  r.caja(x - 1, 94, 3, 1, M.hierro)
  r.caja(x - 1, 83, 3, 2, M.farola)
  r.punto(x, 82, M.hierro)
}

/** Fila del suelo del paseo: aquí andará la gente en la fase 5. */
export const PASEO = 95

const REPARTO = [0, 0, 1, 1, 1, 2, 3, 3, 4, 5]

function paseo(r: Rejilla, rnd: () => number, e: Epoca, copas: Copa[]) {
  r.caja(0, PASEO, FIN_MUELLE, 2, M.paseo)
  for (let x = 0; x < FIN_MUELLE; x += 6) r.punto(x, PASEO + 1, M.paseoSombra)
  // Alternancia sin patrón fijo: árbol, hueco con banco, palmeras sueltas o en pareja.
  let x = 318
  let anterior = -1
  while (x < 672) {
    // Las palmeras mandan: es el Palmeral.
    let tipo = REPARTO[Math.floor(rnd() * REPARTO.length)]!
    if (tipo === anterior) tipo = (tipo + 1) % 6
    anterior = tipo
    if (tipo === 0) {
      palmera(r, rnd, x + 3, 94, 11 + Math.floor(rnd() * 10))
      x += 11 + rnd() * 6
    } else if (tipo === 1) {
      palmera(r, rnd, x + 3, 94, 15 + Math.floor(rnd() * 6))
      palmera(r, rnd, x + 8, 94, 9 + Math.floor(rnd() * 4))
      x += 17 + rnd() * 6
    } else if (tipo === 2) {
      const radio = 4 + Math.floor(rnd() * 3)
      const copa = { x: Math.round(x + radio), y: Math.round(94 - radio * 1.7), radio }
      // Gasta el mismo azar que el árbol de antes: así lo que viene detrás no se mueve de sitio.
      for (let i = 0; i < radio * 6; i++) rnd()
      caduco(r, e, copa.x, 94, radio, copas.length === 2)
      copas.push(copa)
      x += radio * 2 + 4 + rnd() * 4
    } else if (tipo === 3) {
      banco(r, x + 3)
      luminaria(r, x + 13)
      x += 19 + rnd() * 5
    } else if (tipo === 4) {
      arbol(r, rnd, x + 3, 94, 3, true)
      arbol(r, rnd, x + 11, 94, 3, true)
      x += 18 + rnd() * 5
    } else {
      cipres(r, x + 2, 95, 9 + Math.floor(rnd() * 5))
      mata(r, x + 8, 93, rnd() < 0.5)
      x += 14 + rnd() * 5
    }
  }
  for (const copa of copas) alfombra(r, e, copa, 94)
  for (const f of [334, 712, 734]) luminaria(r, f)
}

function puerto(r: Rejilla, rnd: () => number) {
  r.caja(0, 97, FIN_MUELLE, 3, M.muelleSombra)
  r.caja(0, 97, FIN_MUELLE, 1, M.muelle)
  // Defensas y escalas en la pared del muelle.
  for (let x = 9; x < FIN_MUELLE - 6; x += 17) r.caja(x, 98, 2, 2, M.hierro)
  for (let x = 330; x < FIN_MUELLE; x += 34) r.caja(x, 96, 2, 1, M.hierro)
  // Grúas del muelle de carga.
  for (const x of [200, 244]) {
    r.caja(x, 62, 2, 33, M.grua)
    r.caja(x + 12, 62, 2, 33, M.grua)
    r.linea(x + 1, 93, x + 12, 76, M.grua)
    r.linea(x + 1, 76, x + 12, 64, M.grua)
    r.caja(x - 20, 60, 46, 2, M.grua)
    r.caja(x + 4, 50, 2, 10, M.grua)
    r.linea(x + 4, 50, x - 18, 60, M.hierro)
    r.linea(x + 5, 50, x + 24, 60, M.hierro)
    r.caja(x + 5, 62, 6, 4, M.calSombra)
    r.caja(x - 12, 62, 1, 12, M.hierro)
    r.caja(x - 14, 74, 5, 3, M.azulejo)
    r.caja(x + 4, 49, 2, 1, M.farola)
  }
  const cajas = [M.salmon, M.azulejo, M.ocre, M.teja]
  for (let x = 176; x < 306; x += 9)
    for (let j = 0; j < 1 + Math.floor(rnd() * 3); j++) {
      r.caja(x, 91 - j * 4, 8, 4, cajas[Math.floor(rnd() * 4)]!)
      r.caja(x, 94 - j * 4, 8, 1, M.muelleSombra)
      for (let i = 2; i < 8; i += 2) r.punto(x + i, 92 - j * 4, M.muelleSombra)
    }
}

/** Remate del muelle: bloques de roca que bajan hasta el agua, con una baliza en la punta. */
function espigon(r: Rejilla, rnd: () => number) {
  const largo = FIN_ESPIGON - FIN_MUELLE
  const cima = (x: number) => 89 + 6 * Math.max(0, (x - FIN_MUELLE) / largo)
  r.relieve(FIN_MUELLE - 2, FIN_ESPIGON - 2, r.alto, (x) => cima(x) + 2, M.rocaSombra)
  // De atrás adelante: cada bloque con su cara clara arriba y su sombra debajo.
  for (let fila = 0; fila < 4; fila++)
    for (let x = FIN_MUELLE - 3 + (fila % 2) * 3; x < FIN_ESPIGON - 1; x += 5 + Math.floor(rnd() * 3)) {
      const y = cima(x) + 1 + fila * 3 + rnd()
      if (y > r.alto) continue
      const w = 5 + Math.floor(rnd() * 3)
      r.caja(x, y - 1, w - 1, 3, M.roca)
      r.caja(x + 1, y - 2, w - 3, 1, M.rocaLuz)
      r.punto(x + 1, y - 1, M.rocaLuz)
      r.caja(x + w - 2, y, 1, 2, M.rocaSombra)
      r.caja(x, y + 1, w - 1, 1, M.rocaSombra)
    }
  const b = FIN_ESPIGON - 8
  r.caja(b, 86, 3, 11, M.cal)
  r.caja(b, 86, 1, 11, M.calSombra)
  r.caja(b, 90, 3, 2, M.baliza)
  r.caja(b, 84, 3, 2, M.baliza)
}

function farola(r: Rejilla) {
  const x = 690
  r.caja(x - 12, 88, 25, 8, M.cal)
  r.caja(x - 12, 88, 3, 8, M.calSombra)
  r.caja(x - 13, 87, 27, 1, M.calSombra)
  for (let i = x - 8; i < x + 11; i += 5) r.caja(i, 90, 2, 3, M.ventanaPronto)
  r.caja(x - 7, 80, 15, 7, M.cal)
  r.caja(x - 7, 80, 2, 7, M.calSombra)
  r.caja(x - 8, 79, 17, 1, M.calSombra)
  for (let y = 54; y < 79; y++) {
    const w = 3 + Math.floor((y - 54) / 10)
    r.caja(x - w, y, w * 2 + 1, 1, M.cal)
    r.caja(x - w, y, 2, 1, M.calSombra)
  }
  r.caja(x - 3, 66, 7, 1, M.calSombra)
  r.caja(x, 70, 1, 3, M.ventanaPronto)
  r.caja(x, 59, 1, 3, M.ventanaPronto)
  r.caja(x - 5, 53, 11, 1, M.hierro)
  r.caja(x - 5, 51, 1, 2, M.hierro)
  r.caja(x + 5, 51, 1, 2, M.hierro)
  r.caja(x - 2, 47, 5, 6, M.farola)
  r.caja(x - 3, 46, 7, 1, M.hierro)
  r.caja(x - 2, 45, 5, 1, M.hierro)
  r.caja(x - 1, 44, 3, 1, M.hierro)
  r.caja(x, 41, 1, 3, M.hierro)
}

/** `copas` se llena con los árboles que cambian. Fuera de ellos, las flores y el suelo, la ciudad es la misma todo el año. */
export function dibujarCiudad(e: Epoca = epocaForzada('verano'), copas: Copa[] = []): Rejilla {
  const r = new Rejilla(MUNDO, ORILLA + 2)
  const rnd = azar(1887)
  sierras(r)
  barrio(r, rnd, e, 0, 330, 92, [12, 24], true)
  barrio(r, rnd, e, 382, 450, 92, [14, 24], true)
  gibralfaro(r, rnd)
  barrio(r, rnd, e, 0, 330, 95, [15, 26], false)
  // Casas bajas en los collados, para dejar ver el sol al salir.
  barrio(r, rnd, e, 332, 376, 95, [9, 13], false)
  barrio(r, rnd, e, 455, 482, 95, [9, 12], false)
  barrio(r, rnd, e, 588, 672, 95, [12, 22], false)
  barrio(r, rnd, e, 708, 736, 95, [8, 13], false)
  alcazaba(r)
  catedral(r)
  // Al este del muelle, mar abierto: la costa del fondo acaba en el horizonte.
  r.caja(FIN_MUELLE, HORIZONTE, MUNDO - FIN_MUELLE, r.alto - HORIZONTE, 0)
  puerto(r, rnd)
  paseo(r, rnd, e, copas)
  farola(r)
  espigon(r, rnd)
  return r
}

export interface Barco {
  dibujo: Rejilla
  /** Posición en el mundo y fila de la línea de flotación. */
  x: number
  flotacion: number
  /** Píxeles por segundo; 0 si está fondeado. */
  velocidad: number
}

/** Pocos y discretos: un velero y un pesquero que pasan, una jábega fondeada y un mercante en el horizonte. */
export function crearBarcos(): Barco[] {
  const velero = new Rejilla(20, 26)
  for (let i = 0; i < 17; i++) {
    velero.caja(9 - Math.floor(i * 0.42), 2 + i, Math.floor(i * 0.42) + 1, 1, M.vela)
    if (i > 3) velero.caja(11, 2 + i, Math.floor((i - 3) * 0.5) + 1, 1, M.calSombra)
  }
  velero.caja(10, 0, 1, 21, M.tronco)
  velero.caja(2, 21, 16, 1, M.cal)
  velero.caja(3, 22, 14, 2, M.casco)
  velero.caja(5, 24, 10, 1, M.casco)
  velero.punto(15, 20, M.farola)

  const jabega = new Rejilla(22, 8)
  jabega.linea(1, 1, 4, 4, M.cal)
  jabega.linea(20, 0, 17, 4, M.cal)
  jabega.caja(3, 4, 16, 1, M.cal)
  jabega.caja(3, 5, 16, 1, M.teja)
  jabega.caja(4, 6, 14, 1, M.azulejo)
  // El ojo pintado en la proa, como en las jábegas de verdad.
  jabega.punto(17, 5, M.vela)
  jabega.caja(7, 3, 2, 1, M.tronco)
  jabega.caja(12, 3, 2, 1, M.tronco)

  const mercante = new Rejilla(22, 7)
  mercante.caja(1, 4, 20, 2, M.sierraSombra)
  mercante.caja(2, 6, 17, 1, M.sierraSombra)
  mercante.caja(2, 1, 4, 3, M.lejosClaro)
  mercante.punto(3, 0, M.lejosOscuro)
  for (let x = 8; x < 19; x += 4) mercante.caja(x, 3, 3, 1, M.lejosOscuro)
  mercante.punto(4, 2, M.ventanaPronto)

  const pesquero = new Rejilla(16, 11)
  pesquero.caja(5, 0, 1, 7, M.tronco)
  pesquero.linea(5, 1, 12, 6, M.hierro)
  pesquero.caja(8, 3, 4, 4, M.cal)
  pesquero.caja(9, 4, 2, 1, M.ventanaPronto)
  pesquero.caja(0, 7, 16, 1, M.cal)
  pesquero.caja(1, 8, 14, 2, M.azulejo)
  pesquero.caja(2, 10, 12, 1, M.casco)
  pesquero.punto(5, 0, M.farola)

  return [
    { dibujo: pesquero, x: 300, flotacion: 110, velocidad: 0.6 },
    { dibujo: mercante, x: 862, flotacion: 95, velocidad: -0.12 },
    { dibujo: jabega, x: 548, flotacion: 108, velocidad: 0 },
    { dibujo: velero, x: 596, flotacion: 118, velocidad: 0.35 },
  ]
}
