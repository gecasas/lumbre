import { colorear, conBorde, dibujo } from '../dibujos'
import { suerte } from '../rejilla'
import { seco, type Sorpresa } from '../sorpresa'

const RETRATO = conBorde(dibujo('m.........m\nmm.......mm\nmmm.m.m.mmm\nmmmmmmmmmmm\n.mmmYmYmmm.\n..m.mmm.m..\n.....m.....', { m: '#5a4a78', Y: '#ffd84a' }), '#1d1a2c')
const ALAS = ['m...m\nmm.mm\n.mmm.', '.....\nmmmmm\n..m..', '.m.m.\n.mmm.\nm...m']

const murcielagos: Sorpresa = {
  id: 'murcielagos', nombre: 'Murciélagos del campanario', nivel: 'cotidiano', zona: 'cielo', retrato: RETRATO, arriba: 0,
  puede: (m) => m.noche && seco(m) && m.estacion !== 'invierno',
  montar(l) {
    // Más claros que la noche, para que se vean contra el cielo.
    const capas = ALAS.map((a) => colorear(dibujo(a, { m: '#8a7cb4' })))
    const torre = 385 - l.origen
    const cuantos = 9
    const dura = 12 * 26
    return {
      dura,
      pintar(p, t) {
        for (let i = 0; i < cuantos; i++) {
          const v = t - i * 7
          if (v < 0) continue
          // Salen de la torre en espiral y se pierden por la derecha.
          const abre = Math.min(1, v / 60)
          const giro = v * 0.13 + i
          const x = torre + abre * Math.cos(giro) * (22 + suerte(i, 1) * 16) + (v / 90) ** 1.7 * 60
          const y = 34 - abre * 8 + abre * Math.sin(giro * 1.3) * 12 + Math.sin(t * 0.7 + i) * 1.5
          p.poner(capas[[0, 1, 2, 1][Math.floor(t / 2 + i) % 4]!]!, x, y, { presencia: Math.min(1, v / 6, (dura - t) / 14) })
        }
      },
    }
  },
}
export default murcielagos
