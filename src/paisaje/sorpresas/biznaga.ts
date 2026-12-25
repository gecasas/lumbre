import { pintarFigura } from '../boqueron/figura'
import { recorrido } from '../boqueron/trayecto'
import { colorear, conBorde, dibujo } from '../dibujos'
import { paleta, paso, persona, pisar, SUELO, vecino } from '../elenco'
import { crearBiznaga, ruta } from '../heroina'
import { suerte } from '../rejilla'
import { seco, type Lugar, type Numero, type Sorpresa } from '../sorpresa'

const RETRATO = conBorde(dibujo(`
......ww.ww...........
....wwwwwwwww.........
...wwywwwwyww..cc.....
..wwwwwywwwwww.cc.....
..wywwwwwwwyww.cv.....
..wwwwwcccwwww.vv.....
..wwkkccckkwww.vv.....
...wkkccckkww.vv......
...wcccccccw.vvv......
....ccrrcc..vvv.......
lll..cccc.vvvv........
llllvvvvvvvvv.........
.lllvvyvyvvo..........
.lllvvvyvvvo..........
bllovvvvvvoo..........
bblcvvvvvvo...........
.blcvvvvvvo...........
.bbllyyyyyyl..........
bblllvvvvvvll.........
bblllvvv.vvoll........
.bbllvvv..vvoll.......
..bblbbb..bbbl........
...bbbbb..bbbb........`, { w: '#ffffff', y: '#ffd84a', c: '#e2ac82', k: '#1d5a38', r: '#c4504a', v: '#2f9a5a', o: '#1f6f42', l: '#d4f0c0', b: '#f4f7e4' }))
const GATO = dibujo('n.n\nnno\n.oo\nooo', { n: '#d9893f', o: '#f6eedd' })

/** Cruza la bahía haciendo un tirabuzón, se posa en lo alto de la Alcazaba, saluda y se va. */
function patrulla(l: Lugar): Numero {
  const ella = crearBiznaga(l)
  const torre = 527
  const alto = (l.cima(torre)?.y ?? 50) - 4
  const x = torre - l.origen
  const [LLEGA, SALUDA] = [150, 90]
  const va = ruta([[0, l.ancho + 16, 62], [40, x + 120, 28], [66, x + 78, 14], [84, x + 56, 34], [102, x + 84, 40], [120, x + 66, 14], [LLEGA, x, alto]])
  const sale = ruta([[0, x, alto], [16, x - 14, alto - 26], [50, x - 90, 30], [84, x - 180, 46], [130, -20, 16]])
  const dura = LLEGA + SALUDA + 130
  const donde = (t: number) => (t < LLEGA ? va(t) : sale(Math.max(0, t - LLEGA - SALUDA)))
  return {
    dura,
    pintar(p, t) {
      ella.estela(p, t, donde)
      const { x: a, y: b } = donde(t)
      const quieta = t >= LLEGA && t < LLEGA + SALUDA
      const sube = donde(t + 2).y - b < -3
      ella.pintar(p, a, b, quieta ? (Math.floor(t / 7) % 2 && t > LLEGA + 20 ? 'saluda' : 'pie') : sube ? 'sube' : 'vuela', -1)
    },
  }
}

/** Un gato no sabe bajar de la torre. Ella sí. */
function rescate(l: Lugar): Numero {
  const ella = crearBiznaga(l)
  const gato = colorear(GATO, l.tinte)
  const duena = persona(l, vecino(l, 71))
  const torre = 527
  const alto = (l.cima(torre)?.y ?? 50) - 4
  const [x, abajo] = [torre - l.origen, 556 - l.origen]
  const [LLEGA, COGE, BAJA, DEJA] = [96, 34, 60, 80]
  const va = ruta([[0, -14, 26], [40, x * 0.45, 48], [70, x - 34, 22], [LLEGA, x - 8, alto - 1]])
  const baja = ruta([[0, x - 8, alto - 1], [18, x + 2, alto - 10], [40, abajo - 8, 66], [BAJA, abajo - 6, SUELO - 4]])
  const sale = ruta([[0, abajo - 6, SUELO - 4], [18, abajo + 6, 62], [50, abajo + 70, 26], [100, l.ancho + 24, 12]])
  const T = [LLEGA, LLEGA + COGE, LLEGA + COGE + BAJA, LLEGA + COGE + BAJA + DEJA] as const
  const donde = (t: number) => (t < T[0] ? va(t) : t < T[1] ? va(LLEGA) : t < T[2] ? baja(t - T[1]) : sale(Math.max(0, t - T[3])))
  const dura = T[3] + 100
  return {
    dura,
    pintar(p, t) {
      const visto = Math.min(1, t / 10, (dura - t) / 14)
      const suyo = t >= T[2] + 20
      const contenta = suyo && t < T[3] + 40
      pisar(p, duena(suyo ? (contenta ? 'quieto' : paso(t)) : Math.floor(t / 12) % 2 ? 'brazos' : 'senala', !suyo), abajo + (t > T[3] + 40 ? (t - T[3] - 40) * 0.3 : 0), visto, contenta && t % 14 < 4 ? 1 : 0)
      ella.estela(p, t, donde)
      const { x: a, y: b } = donde(t)
      const lleva = t >= T[0] + 16 && !suyo
      const quieta = (t >= T[0] && t < T[1]) || (t >= T[2] && t < T[3])
      if (!lleva && !suyo) p.poner(gato, x - 1, alto + 1 - (t % 26 < 4 ? 1 : 0))
      ella.pintar(p, a, b, quieta ? (t > T[2] + 40 ? 'saluda' : 'pie') : t > T[1] && t < T[2] ? 'sube' : 'vuela', 1)
      if (lleva) p.poner(gato, a + 3, b - 1)
      if (suyo) p.poner(gato, abajo + 3 + (t > T[3] + 40 ? (t - T[3] - 40) * 0.3 : 0), SUELO - 5, { presencia: visto })
    },
  }
}

/** Con El Boquerón: él por los tejados y ella por el aire, dando vueltas a su alrededor. */
function pareja(l: Lugar): Numero {
  const ella = crearBiznaga(l)
  const color = paleta(l, l.noche ? 0.85 : 0.4)
  const cuadros = recorrido({ desde: l.origen, hasta: l.origen + l.ancho - 1, cima: l.cima }, l.semilla)
  const fin = cuadros.length - 1
  const el = (t: number) => cuadros[Math.max(0, Math.min(fin, Math.round(t)))]!
  /** Lo sigue con calma: la media de donde ha estado él. */
  const donde = (t: number) => {
    let [x, y] = [0, 0]
    for (let k = 0; k < 12; k++) {
      const c = el(t - k)
      x += c.x / 12
      y += c.y / 12
    }
    const giro = t * 0.075
    return { x: x - l.origen + Math.cos(giro) * 17, y: Math.max(12, Math.min(82, y - 14 + Math.sin(giro * 1.7) * 9)) }
  }
  return {
    dura: cuadros.length,
    pintar(p, t) {
      ella.estela(p, t, donde, 24)
      const c = el(t)
      pintarFigura((x, y, tono) => p.punto(Math.round(x) - l.origen, y, color(tono), c.detras), c)
      const [a, b] = [donde(t), donde(t + 2)]
      ella.pintar(p, a.x, a.y, b.y - a.y < -3 ? 'sube' : 'vuela', b.x >= a.x ? 1 : -1)
      // Un pétalo le cae a él encima de vez en cuando.
      if (suerte(Math.floor(t / 20), l.semilla % 97) < 0.5) p.punto(a.x, a.y + 4 + (t % 20) * 0.8, color('#ffffff'))
    },
  }
}

const biznaga: Sorpresa = {
  id: 'biznaga', nombre: 'La Biznaga', nivel: 'raro', formas: ['de patrulla', 'rescata a un gato', 'con El Boquerón'], retrato: RETRATO, arriba: 0,
  puede: seco, trasDe: 'senal-biznaga', tambien: (forma) => (forma === 2 ? ['enmascarado'] : []),
  montar: (l) => [patrulla, rescate, pareja][l.forma]!(l),
}
export default biznaga
