import { trazar } from '../../navegacion/trazar'

/** Cinco caras de 12×12. Los ojos y la boca son piezas aparte, para que cada ánimo tenga su gesto. */
const BOCAS = [
  ['............', '....####....', '...######...', '..##....##..', '............'],
  ['............', '............', '....####....', '...#....#...', '............'],
  ['............', '............', '...######...', '............', '............'],
  ['............', '...#....#...', '....####....', '............', '............'],
  ['..########..', '..########..', '...######...', '....####....', '............'],
]
const HUECO = '............'
export const CARA = {
  cabeza: trazar(['..########..', '.##########.', ...Array<string>(8).fill('############'), '.##########.', '..########..']),
  ojos: trazar([HUECO, HUECO, HUECO, '...##..##...', '...##..##...']),
  bocas: BOCAS.map((b) => trazar([...Array<string>(5).fill(HUECO), ...b])),
}

/** Una pila que se llena de abajo arriba, de uno a cinco. */
export const PILA = trazar(['....####....', '..########..', ...Array<string>(9).fill('..#......#..'), '..########..'])
/** La fila de cada carga. */
export const cargaEn = (n: number): number => 2 + 2 * (5 - n)
