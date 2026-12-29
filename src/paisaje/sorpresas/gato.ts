import { colorear, conBorde, dibujo } from '../dibujos'
import { GATO } from '../retratos'
import { buenTiempo, presencia, type Sorpresa } from '../sorpresa'

const COLORES = { o: '#f6eedd', n: '#d9893f', V: '#ffd84a' }
const ANDA = ['o.......n.n\no.......nno\n.o.oonnooVo\n..onnnoooo.\n..onnooon..\n..o.o.o.o..', 'o.......n.n\n.o......nno\n.o.oonnooVo\n..onnnoooo.\n..onnooon..\n...oo..oo..'].map((a) => conBorde(dibujo(a, COLORES)))
const SENTADO = ['.....n.n\n.....nno\n.....oVo\n....noo.\n...nnoo.\no..nooo.\n.oooooo.', '.....n.n\n.....nno\n.....ooo\n....noo.\n...nnoo.\n...nooo.\n.oooooo.\noo......'].map((a) => conBorde(dibujo(a, COLORES)))

const gato: Sorpresa = {
  id: 'gato', nombre: 'Gato por los tejados', nivel: 'cotidiano', zona: 'tejados', retrato: GATO, arriba: 58, puede: buenTiempo,
  montar({ origen, tinte, tejado }) {
    const anda = ANDA.map((d) => colorear(d, tinte))
    const sentado = SENTADO.map((d) => colorear(d, tinte))
    const [DESDE, HASTA, PARA] = [590, 664, 628]
    // Los tejados, con cada salto repartido en dos pasos.
    const alto = Array.from({ length: HASTA - DESDE + 12 }, (_, i) => tejado(DESDE + i))
    const llega = (PARA - DESDE) / 0.4
    const SE_SIENTA = 84
    const dura = Math.ceil((HASTA - DESDE) / 0.4 + SE_SIENTA)
    return {
      dura,
      pintar(p, t) {
        const quieto = t >= llega && t < llega + SE_SIENTA
        const x = DESDE + (quieto ? llega : t < llega ? t : t - SE_SIENTA) * 0.4
        const i = Math.round(x) - DESDE
        const suelo = Math.min(alto[i + 3]!, alto[i + 8]!)
        const como = { presencia: presencia(t, dura, 8) }
        if (quieto) p.poner(sentado[t % 40 > 34 ? 1 : 0]!, x - origen, suelo - 8, como)
        else p.poner(anda[Math.floor(t / 3) % 2]!, x - origen, suelo - 7, como)
      },
    }
  },
}
export default gato
