import { conBorde } from '../dibujos'
import { seco, type Sorpresa } from '../sorpresa'
import { crearHelicoptero, RETRATO_HELICOPTERO } from '../vehiculos'

const helicoptero: Sorpresa = {
  id: 'helicoptero', nombre: 'El helicóptero de las noticias', nivel: 'raro', retrato: conBorde(RETRATO_HELICOPTERO), arriba: 0,
  puede: (m) => seco(m) && m.hora >= 8,
  montar(l) {
    // Cruza, se queda grabando la Alcazaba y sigue.
    const parada = 500 - l.origen
    const [LLEGA, GRABA, SALE] = [120, 130, 130]
    const dura = LLEGA + GRABA + SALE
    const donde = (t: number) => {
      const entra = 1 - (1 - Math.min(1, t / LLEGA)) ** 2
      const sale = Math.max(0, t - LLEGA - GRABA) / SALE
      return { x: -34 + (parada + 34) * entra + sale ** 2 * (l.ancho - parada + 20), y: 22 + Math.sin(t * 0.07) * 3 }
    }
    const pinta = crearHelicoptero(l, donde, (t) => (t > LLEGA - 10 && t < LLEGA + GRABA ? { x: 530 - l.origen + Math.sin(t * 0.05) * 22, y: 78 } : null))
    return { dura, pintar: pinta }
  },
}
export default helicoptero
