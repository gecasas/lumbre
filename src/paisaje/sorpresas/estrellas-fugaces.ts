import { conBorde, dibujo } from '../dibujos'
import { azar, empaquetar, umbral } from '../rejilla'
import type { Sorpresa } from '../sorpresa'

const RETRATO = dibujo('..................E....\n..................E....\n................E.E.E..\n.................EEE...\n...............EEEEEEE.\n..............e..EEE...\n.............ee.E.E.E..\n...........eee....E....\n.........ee.e.....E....\n.......ee.e............\n.....e.e...............\n...e...................\n.e.....................', { E: '#fff6d0', e: '#ffdf8a' })

const estrellas: Sorpresa = {
  id: 'estrellas-fugaces', nombre: 'Estrellas fugaces', nivel: 'raro', retrato: conBorde(RETRATO), arriba: 0,
  puede: (m) => m.noche && ['despejado', 'viento'].includes(m.tiempo),
  montar({ ancho, semilla }) {
    const rnd = azar(semilla)
    const [cabeza, cola] = [empaquetar([255, 250, 224]), empaquetar([196, 208, 240])]
    // De una en una, con espera entre medias: hay que estar mirando.
    let sale = 14
    const lista = Array.from({ length: 9 }, () => {
      const e = { sale, x: ancho * (0.34 + rnd() * 0.62), y: 4 + rnd() * 20, cae: 0.45 + rnd() * 0.35, largo: 15 + Math.floor(rnd() * 9) }
      sale += 26 + Math.floor(rnd() * 34)
      return e
    })
    return {
      dura: sale + 10,
      pintar(p, t) {
        for (const e of lista) {
          const k = t - e.sale
          if (k < 0 || k > e.largo) continue
          for (let n = 0; n < 26; n++) {
            const [x, y] = [Math.round(e.x - k * 3.6 + n), Math.round(e.y + k * 3.6 * e.cae - n * e.cae)]
            const fuerza = (1 - n / 26) * Math.min(1, (e.largo - k) / 6)
            if (y > 0 && umbral(x, y) < fuerza + (n < 3 ? 0.5 : 0)) p.punto(x, y, n < 4 ? cabeza : cola, true)
          }
        }
      },
    }
  },
}
export default estrellas
