import { colorear, conBorde, dibujo } from '../dibujos'
import { paleta, paso, persona, pisar, SUELO, vecino } from '../elenco'
import { deDia, seco, type Sorpresa } from '../sorpresa'

export const GLOBO = '.rrr.\nrrwrr\nrrrwr\nrrrrr\n.rrr.\n..r..'

const globo: Sorpresa = {
  id: 'globo-perdido', nombre: 'Un globo que se escapa', nivel: 'cotidiano', zona: 'cielo', retrato: conBorde(dibujo(GLOBO, { r: '#e0483f', w: '#ffb0a0' })), arriba: 0,
  puede: (m) => deDia(m) && seco(m),
  montar(l) {
    const capa = colorear(dibujo(GLOBO, { r: '#e0483f', w: '#ffb0a0' }), l.tinte)
    const [nina, madre] = [persona(l, vecino(l, 4)), persona(l, vecino(l, 8))]
    const hilo = paleta(l)('#e8e4d8')
    const x0 = 470 - l.origen
    const [SUELTA, dura] = [84, 12 * 26]
    return {
      dura,
      pintar(p, t) {
        const visto = Math.min(1, t / 10, (dura - t) / 14)
        const anda = Math.min(t, SUELTA) * 0.35
        const suelto = Math.max(0, t - SUELTA)
        // Se le va, salta a por él y se queda mirando cómo sube.
        const salta = suelto > 0 && suelto < 40 ? Math.abs(Math.sin(suelto * 0.4)) * 4 : 0
        pisar(p, madre(suelto ? (suelto > 40 ? 'senala' : 'quieto') : paso(t)), x0 + anda - 7, visto)
        pisar(p, nina(suelto ? 'ninoBrazos' : Math.floor(t / 4) % 2 ? 'nino' : 'nino2'), x0 + anda, visto, salta)
        const [gx, gy] = [x0 + anda + 2 + suelto * 0.22 + Math.sin(suelto * 0.09) * 5, SUELO - 16 - suelto * 0.42 - (suelto / 60) ** 2 * 3]
        for (let k = 0; k < 7; k++) p.punto(gx + 1 + Math.sin(k * 0.7 + t * 0.2) * (suelto ? 1 : 0.3), gy + 6 + k, hilo)
        p.poner(capa, gx - 1, gy, { presencia: Math.min(1, t / 10) })
      },
    }
  },
}
export default globo
