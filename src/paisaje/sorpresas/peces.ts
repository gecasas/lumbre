import { colorear, dibujo } from '../dibujos'
import { marLibre, paleta, salpica } from '../elenco'
import { suerte } from '../rejilla'
import { PEZ_SALTA } from '../retratos'
import type { Sorpresa } from '../sorpresa'

const COLORES = { a: '#5f86a8', w: '#e6f0f4', k: '#1d2b3a' }
const [SUBE, LLANO, BAJA] = ['...aa\n..awk\naaww.\na.w..', 'a.aaa.\n.aawka\na.www.', 'a.a..\naaaw.\n..awk\n...aa'].map((a) => dibujo(a, COLORES)) as [ReturnType<typeof dibujo>, ReturnType<typeof dibujo>, ReturnType<typeof dibujo>]

const peces: Sorpresa = {
  id: 'peces', nombre: 'Peces que saltan', nivel: 'cotidiano', zona: 'mar', retrato: PEZ_SALTA, arriba: 84,
  puede: (m) => m.tiempo !== 'tormenta',
  montar(l) {
    const poses = [SUBE, LLANO, BAJA].map((d) => [false, true].map((r) => colorear(d, l.tinte, r)))
    const espuma = paleta(l)('#f2fbfa')
    const mar = marLibre(l)
    const VUELO = 13
    const saltos = Array.from({ length: 11 }, (_, i) => {
      const banco = Math.floor(i / 3)
      return { sale: 8 + banco * 46 + (i % 3) * 7, x: mar.desde + 12 + suerte(l.semilla % 991, banco) * (mar.hasta - mar.desde - 40) + (i % 3) * 9, agua: 106 + Math.floor(suerte(banco, l.semilla % 983) * 12) + (i % 3) * 2, sentido: suerte(banco, 5) < 0.5 ? -1 : 1 }
    })
    return {
      dura: 8 + 4 * 46 + 30,
      pintar(p, t) {
        for (const s of saltos) {
          const k = t - s.sale
          salpica(p, s.x, s.agua, k, espuma, 0.7)
          salpica(p, s.x + s.sentido * 11, s.agua, k - VUELO, espuma, 0.7)
          if (k < 0 || k > VUELO) continue
          const v = k / VUELO
          p.poner(poses[v < 0.35 ? 0 : v < 0.62 ? 1 : 2]![s.sentido < 0 ? 1 : 0]!, s.x + s.sentido * v * 11 - 3, s.agua - 3 - Math.sin(v * Math.PI) * 9)
        }
      },
    }
  },
}
export default peces
