import { colorear, conBorde, dibujo, type Dibujo } from '../dibujos'
import { pisar, salpica, SUELO, tramo } from '../elenco'
import { AGUA, crearPescador, TIRA } from '../pesca/escena'
import { empaquetar, hex } from '../rejilla'
import { BOTA as BOTA_GRANDE, DORADO as DORADO_GRANDE, PEZ as PEZ_GRANDE } from '../retratos'
import type { Sorpresa } from '../sorpresa'

const BOTA = '.kkk.\n.bbb.\n.bbb.\nbbbbb\nbbbbb\nkkkkk'
const PEZ = '.aa.\naaka\nwaaw\nwwww\n.ww.\n.aa.\na..a'
const PIEZAS = [null, dibujo(BOTA, { b: '#7c5b41', k: '#3a2c28' }), dibujo(PEZ, { a: '#5f86a8', w: '#e6f0f4', k: '#1d2b3a' }), dibujo(PEZ, { a: '#f0a83c', w: '#ffe27a', k: '#5a3426' })]
const RETRATO = conBorde(dibujo('...ppp.......\n..ppppp.....m\n...ccc.....m.\n...ccc....m.h\n..ttttt..m..h\n..tttttcm...h\n..ttttt.....h\n..ttttt.....h\n..bbbbb.....h\n..b...b....r.\n..b...b......', { p: '#e6cc96', c: '#c98d66', t: '#4f7a5a', b: '#4a4038', m: '#7c5b41', h: '#dfe8ec', r: '#e0483f' }))
/** Lo que sale en cada forma. */
const [NADA, LA_BOTA, PESCADO, DORADO] = [0, 1, 2, 3]
/** Lo que saca tiene su propia ficha en el álbum. No sacar nada, no. */
export const CAPTURAS: readonly { id: string; forma: number; titulo: string; retrato: Dibujo }[] = [
  { id: 'pescador.pez', forma: PESCADO, titulo: 'Un pez de verdad', retrato: PEZ_GRANDE },
  { id: 'pescador.bota', forma: LA_BOTA, titulo: 'Una bota vieja', retrato: BOTA_GRANDE },
  { id: 'pescador.dorado', forma: DORADO, titulo: 'El pez dorado', retrato: DORADO_GRANDE },
]
/** Fotograma en que ya está fuera del agua y se ve qué es. */
export const FUERA = TIRA + 34

const pescador: Sorpresa = {
  id: 'pescador', nombre: 'El pescador del muelle', nivel: 'cotidiano', zona: 'paseo', formas: ['no pesca nada', 'una bota', 'un pez', 'un pez dorado'], retrato: RETRATO, arriba: 74,
  puede: (m) => (m.hora >= 6 || m.hora < 1) && m.tiempo !== 'tormenta',
  montar(l) {
    const e = crearPescador(l)
    const { x, quien, color } = e
    const pieza = PIEZAS[l.forma] && colorear(PIEZAS[l.forma]!, l.tinte)
    const brillo = empaquetar(hex('#fff6d0'))
    // El dorado se celebra más; con las manos vacías se acaba antes.
    const SALE = 34
    const FIN = [80, 110, 100, 170][l.forma]!
    const dura = TIRA + SALE + FIN
    return {
      dura,
      pintar(p, t) {
        if (t < TIRA) return e.espera(p, t)
        const visto = Math.min(1, (dura - t) / 14)
        const k = t - TIRA
        pisar(p, e.cubo, x - 7, visto)
        if (k < SALE) {
          // Tira hacia atrás y la pieza sale del agua.
          const v = tramo(k, 8, SALE)
          const [hx, hy] = [x + 21 - v * 6, AGUA - v * 18]
          pisar(p, quien(k % 8 < 4 ? 'brazos' : 'quieto'), x - 1)
          e.cana(p, x - 1, 7 * (1 - v) + 1, [hx, hy])
          if (pieza && v > 0) p.poner(pieza, hx - pieza.ancho / 2 + (k % 6 < 3 ? 0 : 1), hy)
          else if (v > 0) p.punto(hx, hy + 1, color('#8d99a6'))
          return salpica(p, x + 21, AGUA, k - 8, color('#f2fbfa'), 1)
        }
        const q = k - SALE
        if (l.forma === NADA || !pieza) {
          // Mira el anzuelo vacío, se encoge de hombros y se va.
          pisar(p, quien(q > 20 && q < 44 ? 'brazos' : 'quieto', q > 50), x, visto)
          return e.cana(p, x, 0, visto > 0.7 ? [x + 14, SUELO - 5] : null)
        }
        if (l.forma === LA_BOTA) {
          // La mira, y la devuelve al agua de una patada.
          const vuela = tramo(q, 46, 66)
          pisar(p, quien(q < 40 ? 'senala' : q < 50 ? 'corre' : 'quieto'), x, visto)
          if (vuela < 1) p.poner(pieza, x + 5 + vuela * 26, SUELO - 5 - Math.sin(vuela * Math.PI) * 14 + vuela * 14)
          return salpica(p, x + 33, AGUA + 1, q - 66, color('#f2fbfa'), 1.2)
        }
        // Lo levanta para que lo vean y al cubo; el dorado lo enseña dando saltos.
        const ensena = l.forma === DORADO ? 110 : 46
        const salta = l.forma === DORADO && q < ensena ? Math.abs(Math.sin(q * 0.35)) * 3 : 0
        const cae = tramo(q, ensena, ensena + 12)
        pisar(p, quien(q < ensena ? 'brazos' : 'agachado', q >= ensena), x, visto, salta)
        if (cae < 1) p.poner(pieza, x - cae * 6, SUELO - 13 - salta + cae * 8, { presencia: visto })
        else if (l.forma === DORADO || q % 16 < 5) p.punto(x - 5, SUELO - 5, color(l.forma === DORADO ? '#ffe27a' : '#5f86a8'))
        // Unas chispas quietas alrededor, que se turnan despacio.
        if (l.forma === DORADO && q < ensena)
          for (const [i, [a, b]] of ([[-4, -14], [8, -12], [-2, -19], [6, -18], [2, -22]] as const).entries()) {
            if ((Math.floor(q / 9) + i) % 3) continue
            for (const [c, d] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) p.punto(x + a + c, SUELO + b + d, brillo)
          }
      },
    }
  },
}
export default pescador
