import { colorear, dibujo } from '../dibujos'
import { paleta, SUELO, pisar } from '../elenco'
import { suerte } from '../rejilla'
import { BARRENDERO } from '../retratos'
import { deDia, seco, type Sorpresa } from '../sorpresa'

const COLORES = { g: '#2f8f5a', p: '#c98d66', v: '#e2d24e', b: '#33415c', m: '#a8703c', e: '#d9b56a' }
const BARRE = ['.gg.....\n.pp.....\nvvvp....\nvvv.m...\nbbb..m..\nb.b..eee', '.gg.....\n.pp.....\nvvvp....\nvvvm....\nbbb.m...\nb.b.eee.', '.gg.....\n.pp.....\nvvv.....\nvvpm....\nbbbm....\nb.beee..'].map((a) => dibujo(a, COLORES))
const HOJAS = ['#d99a34', '#c0562e', '#f0c04e', '#a8622c']

const barrendero: Sorpresa = {
  id: 'barrendero', nombre: 'El barrendero y las hojas', nivel: 'cotidiano', zona: 'paseo', deTemporada: true, retrato: BARRENDERO, arriba: 80,
  puede: (m) => m.estacion === 'otono' && deDia(m) && seco(m),
  montar(l) {
    const capas = BARRE.map((d) => colorear(d, l.tinte))
    const color = paleta(l)
    const x0 = 480 - l.origen
    const [ANDA, SOPLA, MIRA] = [230, 40, 70]
    const dura = ANDA + SOPLA + MIRA
    return {
      dura,
      pintar(p, t) {
        const visto = Math.min(1, t / 10, (dura - t) / 14)
        const x = x0 + Math.min(t, ANDA) * 0.2
        const q = t - ANDA
        // Cuando ya tiene el montón, llega una racha y se lo deshace.
        pisar(p, capas[q > 8 ? 2 : [0, 1, 2, 1][Math.floor(t / 4) % 4]!]!, x, visto)
        const cuantas = Math.min(34, 4 + Math.floor(Math.min(t, ANDA) / 7))
        for (let i = 0; i < cuantas; i++) {
          const fila = Math.floor(Math.sqrt(i))
          const [mx, my] = [x + 9 + (i - fila * fila) - fila * 0.5 + (suerte(i, 1) < 0.3 ? 1 : 0), SUELO - Math.max(0, 5 - fila)]
          const v = Math.max(0, q - suerte(i, 2) * 14)
          const y = Math.min(SUELO, my - Math.sin(Math.min(1, v / 34) * Math.PI) * (10 + suerte(i, 3) * 26) + v * 0.05)
          const lejos = v * (0.9 + suerte(i, 4) * 1.5)
          p.punto(mx + lejos + Math.sin(v * 0.3 + i) * 2, y, color(HOJAS[i % 4]!))
        }
      },
    }
  },
}
export default barrendero
