import { colorear, conBorde, dibujo } from '../dibujos'
import { paso, persona, pisar, SUELO, tramo, vecino } from '../elenco'
import { crearCapa, hex } from '../rejilla'
import { deDia, seco, type Sorpresa } from '../sorpresa'

const COLORES = { w: '#f6fafc', s: '#c9d9ec', k: '#26242e', o: '#f08a3c', r: '#c4403c', m: '#7c5b41' }
const ENTERO = dibujo('...kkk...\n...kkk...\n..kkkkk..\n...www...\n...kwks..\n...wow...\nm..rrrr.m\n.mwwwrsm.\n..wwkwss.\n.wwwwwwss\n.wwwkwwss\n.wwwwwwss\n..wwwwss.', COLORES)

const muneco: Sorpresa = {
  id: 'muneco-nieve', nombre: 'Un muñeco de nieve', nivel: 'cotidiano', zona: 'paseo', deTemporada: true, retrato: conBorde(ENTERO, '#33415c'), arriba: 78,
  puede: (m) => (m.estacion === 'invierno' || m.tiempo === 'nieve') && (seco(m) || m.tiempo === 'nieve') && deDia(m),
  montar(l) {
    const bola = (r: number) => crearCapa(r * 2 + 1, r * 2 + 1, (x, y) => {
      const d = Math.hypot(x - r, y - r)
      return d > r + 0.3 ? null : l.tinte(hex(x - r + (y - r) > r * 0.6 ? COLORES.s : COLORES.w))
    })
    const bolas = [1, 2, 3, 4].map(bola)
    const muneco = colorear(ENTERO, l.tinte)
    const [a, b] = [persona(l, vecino(l, 31)), persona(l, vecino(l, 32))]
    const x = 506 - l.origen
    // Una bola grande, otra encima, y por último la cara, la bufanda y el sombrero.
    const [UNA, OTRA, ADORNOS] = [80, 150, 196]
    const dura = ADORNOS + 190
    const presencia = (t: number) => Math.min(1, t / 10, (dura - t) / 20)
    return {
      dura,
      pintar(p, t) {
        const como = { presencia: presencia(t) }
        const rueda = (desde: number, hasta: number, de: number, mayor: number) => {
          const v = tramo(t, desde, hasta)
          const capa = bolas[Math.min(mayor, Math.floor(v * (mayor + 1)))]!
          const bx = x - (1 - v) * de
          p.poner(capa, bx - capa.ancho / 2, SUELO + 1 - capa.alto, como)
          return bx
        }
        let [ax, bx] = [x - 12, x + 9]
        if (t < UNA) ax = rueda(0, UNA, 44, 3) - 9
        else if (t < ADORNOS) p.poner(bolas[3]!, x - 4, SUELO - 8, como)
        if (t >= UNA && t < OTRA) bx = rueda(UNA, OTRA - 12, -40, 2) + 5
        else if (t >= OTRA && t < ADORNOS) p.poner(bolas[1]!, x - 2, SUELO - 12, como)
        if (t >= ADORNOS) p.poner(muneco, x - 4, SUELO - 12, como)
        const fiesta = t > ADORNOS + 6
        const salta = (k: number) => (fiesta ? Math.abs(Math.sin(t * 0.3 + k)) * 3 : 0)
        const anda = Math.floor(t / 4) % 2 ? 'nino' : 'nino2'
        pisar(p, a(fiesta ? 'ninoBrazos' : t < UNA ? anda : 'nino'), ax, como.presencia, salta(0))
        pisar(p, b(fiesta ? 'ninoBrazos' : t >= UNA && t < OTRA - 12 ? paso(t) === 'anda' ? 'nino' : 'nino2' : 'nino', true), bx, como.presencia, salta(1.4))
      },
    }
  },
}
export default muneco
