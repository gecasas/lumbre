import type { IdEstilo } from '../tema/estilo'
import type { IconoLista } from './tipos'

/** En Píxel, `#` es el color de la lista y `o` el mismo, más apagado. En los demás, `a` es el cuerpo, `b` un detalle encima y `l` solo línea. */
export interface DibujoLista { pixeles: string; a: string; b?: string; l?: string }

export const DIBUJOS_LISTA: Readonly<Record<IconoLista, DibujoLista>> = {
  cine: {
    pixeles: `
............
.##..##..##.
##..##..##..
############
############
####o#######
####ooo#####
####oooo####
####ooo#####
####o#######
############
............`,
    a: 'M3.5 9.7h17v9.8a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1zM3 5.6L19.6 3l.6 3.4L3.5 9z', b: 'M10 12.3l5.2 2.9-5.2 2.9z',
  },
  tele: {
    pixeles: `
..#......#..
...#....#...
....#..#....
############
#oooooooo###
#oooooooo#o#
#oooooooo###
#oooooooo#o#
#oooooooo###
############
..##....##..
............`,
    a: 'M4 7h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z', b: 'M6 9.7h9.5v6.6H6z', l: 'M8 2.8L12 7l4-4.2M8 21.5h8',
  },
  libro: {
    pixeles: `
.##########.
###########.
##oooooo###.
###########.
##oooo#####.
###########.
###########.
###########.
.##########.
#ooooooooo..
.##########.
............`,
    a: 'M12 6.5C9.5 4.5 6.5 4 3 4.3v13.9c3.5-.3 6.5.2 9 2.3 2.5-2.1 5.5-2.6 9-2.3V4.3c-3.5-.3-6.5.2-9 2.2z', b: 'M11.4 7.5h1.2V19h-1.2z',
  },
  mando: {
    pixeles: `
............
............
.####..####.
############
##o#####o###
#ooo##o#####
##o#####o###
############
####....####
###......###
.#........#.
............`,
    a: 'M7.5 7h9a5.5 5.5 0 0 1 5.5 5.5c0 3-1 6-3 6-1.7 0-2.2-2.5-3.5-2.5h-7c-1.3 0-1.8 2.5-3.5 2.5-2 0-3-3-3-6A5.5 5.5 0 0 1 7.5 7z', b: 'M7.2 9.5h1.6v1.5h1.5v1.6H8.8v1.5H7.2v-1.5H5.7V11h1.5zM15 11.8a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0z',
  },
  cubiertos: {
    pixeles: `
.#.#.#...##.
.#.#.#..###.
.#.#.#..###.
.#####..###.
.o###o..###.
...#....###.
...#....##o.
...#.....#..
...#.....#..
...#.....#..
...#.....#..
............`,
    a: 'M15.5 3c2.5 1 3.5 4 3.5 7.5 0 1-.6 1.7-1.5 1.7h-2z', l: 'M15.5 3v18M8 10.5V21M5 3v4.5a3 3 0 0 0 6 0V3M8 3v7.5',
  },
  maleta: {
    pixeles: `
....####....
....#..#....
.##########.
############
##o######o##
##o######o##
##o######o##
##o######o##
##o######o##
############
.##########.
............`,
    a: 'M5 7.5h14A1.5 1.5 0 0 1 20.5 9v10a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V9A1.5 1.5 0 0 1 5 7.5z', b: 'M7 10h1.5v8H7zM15.5 10H17v8h-1.5z', l: 'M9 7.5V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2.5',
  },
  regalo: {
    pixeles: `
..##....##..
.#..#..#..#.
..########..
############
#####oo#####
############
.####oo####.
.####oo####.
.####oo####.
.####oo####.
.##########.
............`,
    a: 'M3.5 8h17v4h-17zM5 13h14v7.5H5z', b: 'M11 8h2v12.5h-2z', l: 'M12 8C9 8 7 6.5 7.5 4.5S11 3.5 12 8c1-4.5 4-5.5 4.5-3.5S15 8 12 8z',
  },
  papel: {
    pixeles: `
.########...
.########o..
.########oo.
.##########.
.##oooooo##.
.##########.
.##oooooo##.
.##########.
.##oooo####.
.##########.
.##########.
............`,
    a: 'M6 3h8.5L19 7.5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z', b: 'M8 10h8v1.3H8zM8 13.3h8v1.3H8zM8 16.6h5v1.3H8z',
  },
  musica: {
    pixeles: `
....########
....########
....#oooooo#
....#......#
....#......#
....#......#
....#......#
..###....###
.####...####
.####...####
..##.....##.
............`,
    a: 'M3.7 18a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0zM14.2 16a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0z', l: 'M9.3 18V6l10.5-2.2V16',
  },
  copa: {
    pixeles: `
.#........#.
.#oooooooo#.
.##########.
..########..
...######...
....####....
.....##.....
.....##.....
.....##.....
.....##.....
...######...
............`,
    a: 'M6.5 3.5h11c.5 5-1.5 9-5.5 9s-6-4-5.5-9z', b: 'M8.2 5h7.6v1.2H8.2z', l: 'M12 12.5V20M8 20.5h8',
  },
  planta: {
    pixeles: `
.....##.....
.###.##.###.
.####..####.
..########..
...######...
.....##.....
.....##.....
..oooooooo..
..oooooooo..
...oooooo...
...oooooo...
............`,
    a: 'M12 12.5C12 8 9 5 3.5 5c0 4.7 3.5 7.5 8.5 7.5zM12 10.5c0-4.2 3-7 8.5-7 0 4.5-3.5 7-8.5 7zM7 15h10l-1.2 6H8.2z', l: 'M12 10.5V15',
  },
  corazon: {
    pixeles: `
............
..##....##..
.####..####.
##oo########
##o#########
############
.##########.
..########..
...######...
....####....
.....##.....
............`,
    a: 'M12 20.5C5.5 16 3 12.7 3 9.2a4.7 4.7 0 0 1 4.7-4.7c1.9 0 3.4 1 4.3 2.6.9-1.6 2.4-2.6 4.3-2.6A4.7 4.7 0 0 1 21 9.2c0 3.5-2.5 6.8-9 11.3z',
  },
  bombilla: {
    pixeles: `
...######...
..########..
.##oo######.
.##o#######.
.##########.
..########..
...######...
....####....
....oooo....
....####....
.....oo.....
............`,
    a: 'M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.7.5 1 1.2 1 2.2h5.6c0-1 .3-1.7 1-2.2A6.5 6.5 0 0 0 12 2.5z', l: 'M9.7 19h4.6M10.5 21.5h3',
  },
  casa: {
    pixeles: `
.....##.....
....####....
...######...
..########..
.##########.
############
.##########.
.###oo#####.
.###oo##oo#.
.###oo##oo#.
.###oo#####.
............`,
    a: 'M3 11.5L12 4l9 7.5h-2V20H5v-8.5z', b: 'M10 14h4v6h-4z',
  },
}

// --- Estrella y corazón, enteros y por mitades

const ESTRELLA = `
.....##.....
.....##.....
....####....
############
.##########.
..########..
..########..
.####..####.
.###....###.
.#........#.
............
............`
/** El contorno, a mano: sacado de las reglas quedaba con agujeros en las puntas. */
const ESTRELLA_HUECA = `
.....##.....
.....##.....
....#..#....
#####..#####
.##......##.
..##....##..
..#..##..#..
.##.#..#.##.
.###....###.
.#........#.
............
............`
const CORAZON = DIBUJOS_LISTA.corazon.pixeles.replaceAll('o', '#')

/** Las filas seguidas de un dibujo de píxel que cumplen algo, como un solo trazo. */
export function trazoDe(pixeles: string, vale: (letra: string, x: number, y: number) => boolean): string {
  let d = ''
  pixeles.trim().split('\n').forEach((fila, y) => {
    for (let x = 0; x < fila.length; x++) {
      if (!vale(fila[x]!, x, y)) continue
      const desde = x
      while (x + 1 < fila.length && vale(fila[x + 1]!, x + 1, y)) x++
      d += `M${desde} ${y}h${x - desde + 1}v1h-${x - desde + 1}z`
    }
  })
  return d
}
/** Solo el borde: los que tocan el vacío. */
function bordeDe(pixeles: string): string {
  const filas = pixeles.trim().split('\n')
  const lleno = (x: number, y: number) => filas[y]?.[x] === '#'
  return trazoDe(pixeles, (c, x, y) => c === '#' && !(lleno(x - 1, y) && lleno(x + 1, y) && lleno(x, y - 1) && lleno(x, y + 1)))
}

export interface Pieza { lado: number; hueco: string; izquierda: string; derecha: string }
const puntas = (fuera: number, dentro: number, y: number): string[] =>
  Array.from({ length: 11 }, (_, i) => { const [r, a] = [i % 2 ? dentro : fuera, (i * Math.PI) / 5]; return `${(12 + r * Math.sin(a)).toFixed(2)} ${(y - r * Math.cos(a)).toFixed(2)}` })
const vectorial = (fuera: number, dentro: number, y = 12.8): Pieza => {
  const p = puntas(fuera, dentro, y)
  return { lado: 24, hueco: `M${p.slice(0, 10).join('L')}z`, derecha: `M${p.slice(0, 6).join('L')}z`, izquierda: `M${p.slice(5).join('L')}z` }
}
export const ESTRELLAS: Readonly<Record<IdEstilo, Pieza>> = {
  pixel: { lado: 12, hueco: trazoDe(ESTRELLA_HUECA, (c) => c === '#'), izquierda: trazoDe(ESTRELLA, (c, x) => c === '#' && x < 6), derecha: trazoDe(ESTRELLA, (c, x) => c === '#' && x >= 6) },
  limpio: vectorial(9.6, 4.5), editorial: vectorial(11.5, 3.7), tactil: vectorial(9.6, 5.4),
}
export const CORAZONES: Readonly<Record<'pixel' | 'moderno', { lado: number; hueco: string; lleno: string }>> = {
  pixel: { lado: 12, hueco: bordeDe(CORAZON), lleno: trazoDe(CORAZON, (c) => c === '#') },
  moderno: { lado: 24, hueco: DIBUJOS_LISTA.corazon.a, lleno: DIBUJOS_LISTA.corazon.a },
}
