import { colorear, conBorde, dibujo } from '../dibujos'
import { paleta, persona, pisar, SUELO, vecino } from '../elenco'
import { suerte } from '../rejilla'
import type { Sorpresa } from '../sorpresa'
import { GLOBO } from './globo-perdido'

const COLORES = [['#e0483f', '#ffb0a0'], ['#f0c04e', '#fff0b0'], ['#3f8fd0', '#b8dcf8'], ['#3fa870', '#b0e8c8'], ['#f08ab0', '#ffd8e6']] as const
const RETRATO = conBorde(dibujo('..rrr..yyy..\n.rrwrryywyy.\n.rrrwryyywy.\n.rrrraaayyy.\n..rraawaay..\n...raaawah..\n....aaaaah..\n..h..aaa.h..\n...h..h.h...\n....h.hh....\n.....hh.....', { r: COLORES[0][0], w: '#fff6ee', y: COLORES[1][0], a: COLORES[2][0], h: '#b8b2a4' }))

/** Al completar un paso de un objetivo: pequeño, y en el momento. */
const globos: Sorpresa = {
  id: 'globos', nombre: 'Globos por un paso más', nivel: 'logro', zona: 'cielo', aPeticion: true, discreta: true, retrato: RETRATO, arriba: 0,
  montar(l) {
    const capas = COLORES.map(([r, w]) => colorear(conBorde(dibujo(GLOBO, { r, w }), '#3a3040'), l.tinte))
    const hilo = paleta(l)('#efe6d2')
    const quien = persona(l, vecino(l, 5))
    const x = 508 - l.origen
    const SUELTA = 14
    const dura = 12 * 19
    return {
      dura,
      pintar(p, t) {
        const visto = Math.min(1, t / 6, (dura - t) / 10)
        pisar(p, quien(t > SUELTA ? 'brazos' : 'saluda'), x, visto, t > SUELTA && t < 60 ? Math.abs(Math.sin(t * 0.35)) * 2 : 0)
        for (let i = 0; i < 10; i++) {
          const v = Math.max(0, t - SUELTA - i * 2)
          const [a, b] = [(i % 4) - 1.5, Math.floor(i / 4)]
          const gx = x + 1 + a * (4 + v * (0.1 + suerte(i, 1) * 0.16)) + Math.sin(v * 0.08 + i) * Math.min(3, v * 0.05)
          const gy = SUELO - 20 - b * 5 - v * (0.42 + suerte(i, 2) * 0.22)
          for (let k = 0; k < 8; k++) p.punto(gx + (v ? Math.sin(k * 0.7 + t * 0.2 + i) * 0.8 : (x + 2 - gx) * (k / 10)), gy + 7 + k, hilo)
          p.poner(capas[i % 5]!, gx - 3, gy, { presencia: visto })
        }
      },
    }
  },
}
export default globos
