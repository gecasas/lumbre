import { colorear, conBorde, dibujo } from '../dibujos'
import { paleta, persona, pisar, salpica, SUELO, vecino } from '../elenco'
import { buenTiempo, deDia, type Sorpresa } from '../sorpresa'

const BOMBA = '.pp.\ncccc\ncbbc\n.cc.'
const RETRATO = conBorde(dibujo('...ppp...\n..ppppp..\n..ccccc..\n.cckckcc.\nccccccccc\ncbbbbbbbc\ncbbbbbbbc\n.ccc.ccc.\n..cc.cc..', { p: '#3b2a26', c: '#c98d66', b: '#d8483f', k: '#1d1a24' }))

const zambullida: Sorpresa = {
  id: 'zambullida', nombre: 'Al agua desde el muelle', nivel: 'cotidiano', zona: 'mar', deTemporada: true, retrato: RETRATO, arriba: 70,
  puede: (m) => m.estacion === 'verano' && deDia(m) && buenTiempo(m) && m.hora >= 10 && m.hora < 21,
  montar(l) {
    const color = paleta(l)
    const x0 = 534 - l.origen
    const panda = [['#d8483f', 0], ['#3f8fb0', 1], ['#f0c04e', 2]].map(([b, i]) => {
      const ropa = { ...vecino(l, 50 + Number(i)), t: '#c98d66', c: '#c98d66', b: String(b) }
      return { quien: persona(l, ropa), bomba: colorear(dibujo(BOMBA, ropa), l.tinte), cabeza: colorear(dibujo('.pp.\n.cc.\nc..c', ropa), l.tinte) }
    })
    const CADA = 74
    const [CORRE, VUELA] = [26, 17]
    const AGUA = 111
    const dura = CADA * 3 + 120
    return {
      dura,
      pintar(p, t) {
        panda.forEach((q, i) => {
          const k = t - i * CADA - 20
          const visto = Math.min(1, t / 10)
          const caeEn = x0 + 14 + i * 12
          if (k < 0) return pisar(p, q.quien('saluda'), x0 - 28 - i * 5, visto)
          if (k < CORRE) return pisar(p, q.quien(k % 4 < 2 ? 'corre' : 'corre2'), x0 - 28 - i * 5 + (k / CORRE) * (28 + i * 5), 1)
          if (k < CORRE + VUELA) {
            const v = (k - CORRE) / VUELA
            return p.poner(q.bomba, x0 + v * (caeEn - x0) - 2, SUELO - 6 - Math.sin(v * Math.PI) * 12 + v * v * (AGUA - SUELO + 6))
          }
          const d = k - CORRE - VUELA
          // El tercero salpica el doble.
          for (const lado of [-3, 0, 3]) salpica(p, caeEn + lado, AGUA, d, color('#f2fbfa'), i === 2 ? 2.2 : 1.4)
          if (d > 16) {
            p.poner(q.cabeza, caeEn - 2, AGUA - 2 + (Math.sin(t * 0.2 + i) > 0 ? 1 : 0), { presencia: Math.min(1, (d - 16) / 6, (dura - t) / 14) })
            for (let n = -1; n < 5; n++) if ((n + Math.floor(t / 5)) % 3) p.punto(caeEn - 2 + n, AGUA + 1, color('#cfe6ee'))
          }
        })
      },
    }
  },
}
export default zambullida
