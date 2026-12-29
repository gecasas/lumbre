import { colorear, dibujo } from '../dibujos'
import { paleta, persona, pisar, SUELO, vecino } from '../elenco'
import { COMETA as RETRATO } from '../retratos'
import { deDia, type Sorpresa } from '../sorpresa'

const COMETA = dibujo('....r....\n...rrw...\n..rrrww..\n.rrrrwww.\nrrrrrwwww\n.aaaayyy.\n..aaayy..\n...aay...\n....a....', { r: '#d8483f', w: '#f0c04e', a: '#2f8f8a', y: '#fbf3e6' })

const cometa: Sorpresa = {
  id: 'cometa', nombre: 'Una cometa', nivel: 'cotidiano', zona: 'cielo', retrato: RETRATO, arriba: 14,
  puede: (m) => deDia(m) && ['viento', 'nuboso', 'despejado'].includes(m.tiempo) && m.hora < 21,
  montar(l) {
    const capa = colorear(COMETA, l.tinte)
    const nino = persona(l, vecino(l, 2))
    const color = paleta(l, 0.15)
    const x0 = 566 - l.origen
    const [SUBE, dura] = [70, 12 * 40]
    const fuerza = l.tiempo === 'viento' ? 1.7 : 1
    return {
      dura,
      pintar(p, t) {
        const visto = Math.min(1, t / 8, (dura - t) / 12)
        // Primero corre para levantarla; luego, quieto, la aguanta.
        const corre = t < SUBE
        const x = x0 - (corre ? t * 0.5 : SUBE * 0.5)
        pisar(p, nino(corre ? (Math.floor(t / 3) % 2 ? 'nino' : 'nino2') : 'ninoBrazos', true), x, visto)
        const alto = Math.min(1, t / SUBE, Math.max(0, (dura - t) / 50))
        const cx = x + 10 + alto * 26 + Math.sin(t * 0.06 * fuerza) * 9 * alto
        const cy = 88 - alto * 58 + Math.sin(t * 0.1 * fuerza + 1) * 5 * alto
        // El hilo hace panza.
        for (let k = 0; k <= 60; k++) {
          const u = k / 60
          p.punto(x + 2 + (cx - x - 2) * u, SUELO - 4 + (cy + 5 - SUELO + 4) * u + Math.sin(u * Math.PI) * 5, color('#e8e4d8'))
        }
        p.poner(capa, cx - 4, cy - 4, { presencia: visto })
        for (let k = 1; k < 13; k++) {
          const [a, b] = [cx + Math.sin(k * 0.6 - t * 0.35) * 2 + k * 0.5, cy + 4 + k]
          p.punto(a, b, color('#fbf3e6'))
          if (k % 4 === 0) for (const lado of [-1, 1]) p.punto(a + lado, b, color(k % 8 ? '#d8483f' : '#f0c04e'))
        }
      },
    }
  },
}
export default cometa
