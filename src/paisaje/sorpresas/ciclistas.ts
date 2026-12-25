import { colorear, conBorde, dibujo } from '../dibujos'
import { pisar, vecino } from '../elenco'
import { seco, type Sorpresa } from '../sorpresa'

const BICI = ['...p.....\n...c.....\n..tttc...\n..tt..h..\n.abbhhha.\na.ab.ha.a\n.a.b...a.', '...p.....\n...c.....\n..tttc...\n..tt..h..\n.abbhhha.\na.ah.ba.a\n.a.....a.']
const con = (ropa: Record<string, string>, bici: string) => BICI.map((a) => dibujo(a, { ...ropa, a: '#2b2f3c', h: bici }))
const BICIS = ['#d8483f', '#2f8f8a', '#f0c04e']

const ciclistas: Sorpresa = {
  id: 'ciclistas', nombre: 'Ciclistas por el paseo', nivel: 'cotidiano', zona: 'paseo', arriba: 88,
  retrato: conBorde(con({ p: '#d8483f', c: '#e8b48c', t: '#3f6f9a', b: '#33415c' }, '#f0c04e')[0]!),
  puede: (m) => seco(m) && m.hora >= 7 && m.hora < 23,
  montar(l) {
    const alReves = l.semilla % 2 === 0
    const grupo = BICIS.map((bici, i) => ({ capas: con({ ...vecino(l, i), p: BICIS[(i + 1) % 3]! }, bici).map((d) => colorear(d, l.tinte, alReves)), detras: i * 17 + (i === 2 ? 14 : 0) }))
    // Recorren el muelle entero, hasta donde se acaba.
    const [desde, hasta] = [-12, Math.min(l.ancho + 4, 736 - l.origen)]
    const dura = Math.ceil((hasta - desde + 52) / 1.5)
    return {
      dura,
      pintar(p, t) {
        for (const g of grupo) {
          const v = t * 1.5 - g.detras
          if (v < 0 || v > hasta - desde) continue
          pisar(p, g.capas[Math.floor((t + g.detras) / 3) % 2]!, alReves ? hasta - v : desde + v, Math.min(1, v / 10 + (l.origen > 0 ? 1 : 0), (hasta - desde - v) / 8))
        }
      },
    }
  },
}
export default ciclistas
