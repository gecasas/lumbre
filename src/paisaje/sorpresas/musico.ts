import { colorear, conBorde, dibujo } from '../dibujos'
import { mezclar } from '../rejilla'
import { buenTiempo, presencia, type Sorpresa } from '../sorpresa'

/** De la misma altura que la gente que pasa. Se le encuentra por las notas. */
const COLORES = { s: '#33415c', c: '#e2ac82', t: '#2f8f8a', g: '#f0b04e', h: '#5a3a28', b: '#2b2f44', a: '#7c5b41', O: '#ffd35c' }
const TOCA = ['.sss...\n..cc...\n.tttthh\n.tgggc.\n..bb...\n..b.b.O', '.sss...\n..cc...\n.tttthh\n.tcggg.\n..bb...\n..b.b.a'].map((a) => dibujo(a, COLORES))
/** El del álbum, más grande para que se vean la guitarra y la gorra. */
const RETRATO = conBorde(dibujo('...ssss....\n..ssssss...\n...cccc....\n....cc.....\n..tttttt..h\n.ttggttchh.\n.cgghghh...\n..ggggt....\n..bbbbbb...\n..b....b.a.\n..b....baOa', COLORES))
/** Oscuras con borde claro: se leen sobre cualquier fachada, de día y de noche. */
const NOTAS = ['.nn\n.n.\n.n.\nnn.', '.nnnn\n.n..n\n.n..n\nnn.nn'].map((a) => conBorde(dibujo(a, { n: '#2b2150' }), '#fff6d8'))

/** Huecos del paseo, por orden de preferencia: se pone en el primero que no tape un barco. */
const SITIOS = [604, 574, 634, 528, 660, 492] as const

const musico: Sorpresa = {
  id: 'musico', nombre: 'Músico callejero', nivel: 'cotidiano', zona: 'paseo', retrato: RETRATO, arriba: 50,
  puede: (m) => buenTiempo(m) && m.hora >= 11 && m.hora < 23,
  montar({ ancho, origen, tinte, noche, hayBarco }) {
    const x = (SITIOS.find((s) => s - origen > 4 && s - origen < ancho - 24 && !hayBarco(s, 7)) ?? SITIOS[0]) - origen
    const toca = TOCA.map((d) => colorear(d, (c) => mezclar(tinte(c), c, noche ? 0.35 : 0)))
    const notas = NOTAS.map((d) => colorear(d))
    const dura = 12 * 32
    return {
      dura,
      pintar(p, t) {
        p.poner(toca[Math.floor(t / 4) % 2]!, x, 91, { presencia: presencia(t, dura) })
        for (let i = 0; i < 3; i++) {
          const vida = (t - 20 - i * 17) % 51
          if (t < 20 + i * 17 || t > dura - 30) continue
          p.poner(notas[i % 2]!, x + 4 + Math.sin(vida * 0.18 + i) * 4 + i * 2, 83 - vida * 0.5, { presencia: Math.min(1, (51 - vida) / 16) })
        }
      },
    }
  },
}
export default musico
