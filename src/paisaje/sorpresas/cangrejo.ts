import { colorear, dibujo } from '../dibujos'
import { orillaPlaya } from '../malaga/playa'
import { CANGREJO } from '../retratos'
import type { Sorpresa } from '../sorpresa'

const COLORES = { r: '#d8483f', k: '#1d1a24', o: '#f0784f' }
const ANDA = ['r.k.k.r\nrrrrrrr\n.ooooo.\nr.r.r.r', '.rk.kr.\n.rrrrr.\n.ooooo.\n.r.r.r.'].map((a) => dibujo(a, COLORES))
const PINZAS = dibujo('r.....r\nr.k.k.r\nrrrrrrr\n.ooooo.\nr.r.r.r', COLORES)

const cangrejo: Sorpresa = {
  id: 'cangrejo', nombre: 'Un cangrejo en la orilla', nivel: 'cotidiano', zona: 'playa', retrato: CANGREJO, arriba: 84,
  puede: (m) => !['tormenta', 'nieve'].includes(m.tiempo),
  montar(l) {
    const anda = ANDA.map((d) => colorear(d, l.tinte))
    const pinzas = colorear(PINZAS, l.tinte)
    const [desde, hasta] = [652 - l.origen, Math.min(l.ancho - 12, 744 - l.origen)]
    const recorre = Math.max(30, hasta - desde)
    // Tres carreritas de lado, con parada para amenazar a las olas.
    const [CORRE, PARA] = [44, 40]
    const dura = (CORRE + PARA) * 3
    return {
      dura,
      pintar(p, t) {
        const n = Math.floor(t / (CORRE + PARA))
        const k = t % (CORRE + PARA)
        const x = desde + ((n + Math.min(1, k / CORRE)) / 3) * recorre
        const y = Math.round(orillaPlaya(x + l.origen)) + 1
        const como = { presencia: Math.min(1, t / 8, (dura - t) / 8) }
        if (k < CORRE) p.poner(anda[Math.floor(t / 2) % 2]!, x, y, como)
        else if (Math.floor(k / 5) % 2) p.poner(pinzas, x, y - 1, como)
        else p.poner(anda[0]!, x, y, como)
      },
    }
  },
}
export default cangrejo
