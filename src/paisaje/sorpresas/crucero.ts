import { colorear, dibujo } from '../dibujos'
import { paleta } from '../elenco'
import { CRUCERO } from '../retratos'
import type { Sorpresa } from '../sorpresa'

const FILAS = [
  '.....................................rrr..............................',
  '....................................rrrrr.............................',
  '..........m.........................rwwwr............m................',
  '..........m...............wwwwwwwwwwwwwwwwwwwwww.....m................',
  '........wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww.............',
  '......wwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvkkkww..........',
  '.....wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww.........',
  '....wwwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvww........',
  '...sooossooossooossooossooossooossooossooosswwwwwwwwwwwwwwwwwww.......',
  '..wwwwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwvwwwwwww..',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  '.aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa..',
  '..aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa....',
  '...bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.....',
].join('\n')
const barco = (luces: boolean) => dibujo(FILAS, { w: '#f6f4ec', v: luces ? '#ffd98a' : '#5f7f95', V: '#ffd98a', k: '#2c3f54', r: '#d8483f', s: '#c9d2d8', o: '#e8923c', a: '#2f5f8f', b: '#a83a34', m: '#8d99a6' })

const crucero: Sorpresa = {
  id: 'crucero', nombre: 'Un crucero entra en el puerto', nivel: 'raro', retrato: CRUCERO, arriba: 84,
  puede: (m) => m.tiempo !== 'tormenta' && m.tiempo !== 'niebla',
  montar(l) {
    const capa = colorear(barco(l.noche), l.tinte)
    const [color, viva] = [paleta(l), paleta(l, 0.95)]
    const desde = Math.min(l.ancho - 100, 100)
    const V = Math.max(0.5, (l.ancho - desde + 80) / (12 * 90))
    const dura = Math.ceil((l.ancho - desde + 80) / V)
    return {
      dura,
      pintar(p, t) {
        // Entra por la derecha, despacio, y se pierde detrás del letrero.
        const x = Math.round(l.ancho + 4 - t * V)
        const y = 100
        for (let j = 0; j < capa.alto; j++) for (let i = 0; i < capa.ancho; i++) {
          // La proa va delante: el dibujo mira a la izquierda.
          const c = capa.datos[j * capa.ancho + capa.ancho - 1 - i]!
          if (c && (x + i > desde + 40 || (i * 7 + j * 5) % 11 < ((x + i - desde) / 40) * 11)) p.punto(x + i, y + j, c)
        }
        if (l.noche) for (let i = 0; i < 24; i++) for (const j of [5, 7, 9]) if ((i * 5 + j) % 4) p.punto(x + 12 + i * 2, y + j, viva('#ffd98a'))
        // Humo de la chimenea y bigotes de espuma.
        for (let n = 0; n < 9; n++) {
          const k = (t * 0.5 + n * 5) % 45
          if (l.ancho > x + 31) p.punto(x + 31 + k * 0.7, y - 1 - k * 0.24 + Math.sin(k * 0.3 + n), color(k < 20 ? '#c9ced8' : '#e2e6ea'))
        }
        for (let n = 0; n < 72; n++) if ((n * 3 + Math.floor(t / 3)) % 4 && x + n > desde + 30) p.punto(x + n, y + 14 + (Math.sin(n * 0.6 + t * 0.2) > 0.3 ? 1 : 0), color('#dff0f4'))
      },
    }
  },
}
export default crucero
