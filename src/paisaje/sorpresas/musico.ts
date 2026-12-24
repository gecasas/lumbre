import { colorear, conBorde, dibujo } from '../dibujos'
import { buenTiempo, presencia, type Sorpresa } from '../sorpresa'

const COLORES = { s: '#33415c', c: '#e2ac82', t: '#c4553d', g: '#c98a3f', h: '#5a3a28', b: '#33415c', a: '#7c5b41', O: '#ffd35c' }
const TOCA = ['...ssss....\n..ssssss...\n...cccc....\n....cc.....\n..tttttt..h\n.ttggttchh.\n.cgghghh...\n..ggggt....\n..bbbbbb...\n..b....b.a.\n..b....baOa', '...ssss....\n..ssssss...\n...cccc....\n....cc.....\n..tttttt..h\n.ttggttchh.\n.tgchghh...\n..ggggt....\n..bbbbbb...\n..b....b.a.\n..b....baaa'].map((a) => conBorde(dibujo(a, COLORES)))
const NOTAS = ['.nn\n.n.\n.n.\nnn.', 'nnnn\nn..n\nn..n\nn..n'].map((a) => dibujo(a, { n: '#22273f' }))
const NOTAS_NOCHE = NOTAS.map((d) => ({ ...d, colores: { n: [255, 236, 170] as const } }))

/** Huecos del paseo, por orden de preferencia: se pone en el primero que no tape un barco. */
const SITIOS = [604, 566, 634, 528, 660, 492] as const

const musico: Sorpresa = {
  id: 'musico', nombre: 'Músico callejero', frecuencia: 'diaria', retrato: TOCA[0]!, arriba: 58,
  puede: (m) => buenTiempo(m) && m.hora >= 11 && m.hora < 23,
  montar({ ancho, origen, noche, tinte, hayBarco }) {
    const x = (SITIOS.find((s) => s - origen > 4 && s - origen < ancho - 24 && !hayBarco(s, 13)) ?? SITIOS[0]) - origen
    const toca = TOCA.map((d) => colorear(d, tinte))
    const notas = (noche ? NOTAS_NOCHE : NOTAS).map((d) => colorear(d))
    const dura = 12 * 32
    return {
      dura,
      pintar(p, t) {
        p.poner(toca[Math.floor(t / 4) % 2]!, x - 1, 85, { presencia: presencia(t, dura) })
        for (let i = 0; i < 3; i++) {
          const vida = (t - 20 - i * 17) % 51
          if (t < 20 + i * 17 || t > dura - 30) continue
          p.poner(notas[i % 2]!, x + 9 + Math.sin(vida * 0.18 + i) * 4 + i * 3, 82 - vida * 0.42, { presencia: Math.min(1, (51 - vida) / 16) })
        }
      },
    }
  },
}
export default musico
