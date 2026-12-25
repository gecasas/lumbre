/** El tiempo del letrero, en píxeles: icono y temperatura. Siempre sobre su propio fondo oscuro, para que se lea con cualquier paleta. */
import { CIFRAS } from '../componentes/Cifras'
import { dibujo, type Dibujo } from '../paisaje/dibujos'
import type { Tiempo } from '../paisaje/escena'
import { empaquetar, hex, umbral, type Capa } from '../paisaje/rejilla'
import { aspecto, type Tramos } from './tramos'

const TINTAS = {
  a: '#ffd35c', b: '#fff2b0', l: '#f4eed2', m: '#c9c3a6', e: '#fff6d0', w: '#f4f7fb', s: '#b9c6d6', n: '#8b9cc0', o: '#6b7ba3', g: '#93a3b8', h: '#69788f',
  r: '#6fb8f0', y: '#ffd84a', f: '#ffffff', v: '#d6e4ee', t: '#d9904a',
}
const SOL = '....a....\n.a.....a.\n...aaa...\n..abbba..\na.abbba.a\n..abbba..\n...aaa...\n.a.....a.\n....a....'
const LUNA = '...lll...\n..lll..e.\n.lll.....\n.lll...e.\n.lll.....\n.llll..l.\n..llllll.\n...llll..\n.........'
const SOL_CHICO = '..a..a.\na.....a\n..aaa..\n.abbba.\naabbbaa\n.abbba.'
const LUNA_CHICA = '..lll.\n.ll...\nlll...\nlll..l\n.lllll\n..lll.'
const NUBE = '...wwww....\n.wwwwwwww..\nwwwwwwwwwww\nwwwwwwwwwww\n.sssssssss.'
const NUBE_OSCURA = NUBE.replaceAll('w', 'g').replaceAll('s', 'h')
const NUBE_NOCHE = NUBE.replaceAll('w', 'n').replaceAll('s', 'o')

type Pieza = readonly [arte: string, x: number, y: number]
/** Once por nueve. De noche asoma la luna, y las nubes se apagan. */
const PIEZAS: Record<Tiempo, readonly [dia: readonly Pieza[], noche: readonly Pieza[]]> = {
  despejado: [[[SOL, 1, 0]], [[LUNA, 1, 0]]],
  nuboso: [[[SOL_CHICO, 4, 0], [NUBE, 0, 4]], [[LUNA_CHICA, 5, 0], [NUBE_NOCHE, 0, 4]]],
  cubierto: [[[NUBE_OSCURA, 1, 0], [NUBE, 0, 4]], [[LUNA_CHICA, 5, 0], [NUBE_NOCHE, 1, 1], [NUBE_NOCHE.replaceAll('o', 'h'), 0, 4]]],
  viento: [[['.....vv....\n....v..v...\nvvvvvvvv...\n...........\nvvvvvvvvvv.\n..........v\n.vvvvv..vv.\n......v....\n....vv...t.', 0, 0]], [['e....nn....\n....n..n..e\nnnnnnnnn...\n...........\nnnnnnnnnnn.\n..........n\n.nnnnn..nn.\n......n....\n.e..nn...t.', 0, 0]]],
  niebla: [[[SOL_CHICO, 2, 0], ['.sssssss.ss\n...........\nsss.sssssss\n...........\n.ssssss.ss.', 0, 4]], [[LUNA_CHICA, 3, 0], ['.nnnnnnn.nn\n...........\nnnn.nnnnnnn\n...........\n.nnnnnn.nn.', 0, 4]]],
  lluvia: [[[NUBE, 0, 0], ['r...r...r\n..r...r..\nr...r...r', 1, 6]], [[LUNA_CHICA, 5, 0], [NUBE_NOCHE, 0, 1], ['r...r...r\n..r...r..\nr...r...r', 1, 6]]],
  tormenta: [[[NUBE_OSCURA, 0, 0], ['r...yy...\n...yyyy.r\n....yy...\nr..yy...r', 1, 5]], [[LUNA_CHICA, 5, 0], [NUBE_NOCHE, 0, 1], ['r...yy...\n...yyyy.r\nr..yy...r', 1, 6]]],
  nieve: [[[NUBE, 0, 0], ['f...f...f\n..f...f..\nf...f...f', 1, 6]], [[LUNA_CHICA, 5, 0], [NUBE_NOCHE, 0, 1], ['f...f...f\n..f...f..\nf...f...f', 1, 6]]],
}

export const ANCHO_ICONO = 11
const guardados = new Map<string, Dibujo>()
export function iconoTiempo(tiempo: Tiempo, noche: boolean): Dibujo {
  const clave = `${tiempo}${noche}`
  const ya = guardados.get(clave)
  if (ya) return ya
  const celdas = Array.from({ length: 9 }, () => Array<string>(ANCHO_ICONO).fill('.'))
  for (const [arte, x, y] of PIEZAS[tiempo][noche ? 1 : 0])
    arte.split('\n').forEach((fila, j) => [...fila].forEach((c, i) => { if (c !== '.' && celdas[y + j]?.[x + i]) celdas[y + j]![x + i] = c }))
  const d = dibujo(celdas.map((f) => f.join('')).join('\n'), TINTAS)
  guardados.set(clave, d)
  return d
}

export interface Marcador {
  tiempo: Tiempo
  noche: boolean
  /** `null` si se sabe el cielo pero no los grados. */
  grados: number | null
  tramos: Tramos
}

export const ALTO_MARCADOR = 11
const [MARGEN, SEPARA] = [2, 3]
/** El grado, colgado arriba. */
const GRADO = ['###', '#.#', '###']
const cifras = (grados: number) => [...String(grados)].map((c) => CIFRAS[c]!.split(' '))

export function anchoMarcador({ grados }: Marcador): number {
  if (grados === null) return MARGEN * 2 + ANCHO_ICONO
  return MARGEN * 2 + ANCHO_ICONO + SEPARA + cifras(grados).reduce((n, c) => n + c[0]!.length + 1, 0) + GRADO[0]!.length
}
/** Si hay algo que mover. Con buen tiempo no se repinta nada. */
export const seMueve = (m: Marcador): boolean => {
  if (m.grados === null) return false
  const a = aspecto(m.grados, m.tramos)
  return a.escarcha > 0 || a.sofoco > 0
}

const HIELO = empaquetarTarde('#ffffff')
const COPO = empaquetarTarde('#8fb4d6')
const GOTA = [empaquetarTarde('#8fd6ff'), empaquetarTarde('#e8f8ff')] as const
const CALIMA = empaquetarTarde('#8a4034')
/** `empaquetar` depende del procesador y se calcula al pintar, no al cargar el archivo. */
function empaquetarTarde(c: string): () => number {
  let v = 0
  return () => (v ||= empaquetar(hex(c)))
}

/** Pinta encima de una capa vacía. `tic` va a 12 por segundo. */
export function pintarMarcador(capa: Capa, m: Marcador, tic: number): void {
  capa.datos.fill(0)
  const dentro = (x: number, y: number) => x >= 0 && y >= 0 && x < capa.ancho && y < capa.alto
  const poner = (x: number, y: number, c: number) => {
    if (dentro(x, y)) capa.datos[y * capa.ancho + x] = c
  }
  const icono = iconoTiempo(m.tiempo, m.noche)
  icono.filas.forEach((f, y) => [...f].forEach((c, x) => { const color = icono.colores[c]; if (color) poner(MARGEN + x, 1 + y, empaquetar(color)) }))
  if (m.grados === null) return
  const { color, escarcha, sofoco } = aspecto(m.grados, m.tramos)
  const tinta = empaquetar(color)
  const arriba = 3
  const x0 = MARGEN + ANCHO_ICONO + SEPARA
  let x = x0
  const techo: [number, number][] = []
  const pintar = (filas: readonly string[], y0: number) => {
    const ancho = filas[0]!.length
    for (let i = 0; i < ancho; i++) {
      const primera = filas.findIndex((f) => f[i] === '#')
      filas.forEach((f, j) => f[i] === '#' && poner(x + i, y0 + j, tinta))
      // Solo lo más alto: dentro de un 4 la nieve lo convertiría en otra cifra.
      if (primera === 0) techo.push([x + i, y0])
    }
    x += ancho + 1
  }
  for (const c of cifras(m.grados)) pintar(c, arriba)
  const xGrado = x
  const conNieve = techo.length
  pintar(GRADO, arriba)
  // Con nieve encima, el grado parecería una letra.
  techo.length = conNieve
  // Los adornos nunca tocan una cifra: dejan un píxel de aire alrededor, y así siempre se lee.
  const adorno = (ax: number, ay: number, c: number) => {
    if (ax < x0 - 2) return
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (dentro(ax + i, ay + j) && capa.datos[(ay + j) * capa.ancho + ax + i] === tinta) return
    poner(ax, ay, c)
  }
  if (sofoco)
    // Aire caliente que sube a los lados y por encima.
    for (let i = 0; x0 - 2 + i * 5 < capa.ancho; i++)
      for (let k = 0; k < 3 + Math.round(sofoco * 3); k++) {
        const y = capa.alto - 1 - ((Math.floor(tic / 3) + k + i * 4) % (capa.alto + 3))
        adorno(x0 - 2 + i * 5 + Math.round(Math.sin(y * 1.1 + i * 2)), y, CALIMA())
      }
  if (escarcha) {
    // La nieve se posa en lo alto de las cifras, más cuanto más frío.
    for (const [i, y] of techo) {
      if (umbral(i * 3, y) > 0.4 + escarcha * 0.5) continue
      poner(i, y - 1, HIELO())
      if (escarcha > 0.7 && umbral(i, y + 2) < 0.4) poner(i, y - 2, HIELO())
    }
    const copos = 3 + Math.round(escarcha * 5)
    for (let k = 0; k < copos; k++) {
      const vida = Math.floor(tic / 4) + k * 5
      const vuelta = capa.alto + 3
      adorno(x0 - 2 + ((k * 11 + Math.floor(vida / vuelta) * 5) % (capa.ancho - x0 + 2)) + (Math.floor(vida / 3) % 2), vida % vuelta, COPO())
    }
  }
  if (sofoco) {
    // La gota sale debajo del grado, donde no hay cifra; resbala, se para y cae.
    const t = Math.floor(tic / 2) % 34
    const y = t < 10 ? 7 : t < 22 ? 7 + Math.floor((t - 10) / 8) : 8 + (t - 22)
    poner(xGrado + 1, y - 1, GOTA[1]())
    for (const [i, j] of [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]] as const) poner(xGrado + i, y + j, GOTA[i === 0 ? 1 : 0]())
  }
}
