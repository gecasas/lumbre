import { colorear, dibujo } from '../dibujos'
import { paleta, persona, pisar, SUELO, vecino } from '../elenco'
import { PERRO as RETRATO } from '../retratos'
import { deDia, seco, type Sorpresa } from '../sorpresa'

const COLORES = { f: '#a8703c', k: '#33242a', w: '#f0dcb8' }
const PERRO = ['f....ff.\n.ffffffk\n.fffff..\nf.f..f.f', 'f....ff.\n.ffffffk\n.fffff..\n..ff.ff.'].map((a) => dibujo(a, COLORES))
const SENTADO = dibujo('...ff.\n...ffk\n..fff.\nf.fff.\n.ffff.', COLORES)

const perro: Sorpresa = {
  id: 'perro', nombre: 'Un perro con su pelota', nivel: 'cotidiano', zona: 'paseo', arriba: 74, retrato: RETRATO,
  puede: (m) => deDia(m) && seco(m),
  montar(l) {
    const amo = persona(l, vecino(l, 1))
    const [corre, sentado] = [PERRO.map((d) => [false, true].map((r) => colorear(d, l.tinte, r))), colorear(SENTADO, l.tinte)]
    const pelota = paleta(l, 0.3)('#f05a3c')
    const x = 520 - l.origen
    const [VUELTAS, CICLO] = [3, 100]
    const dura = VUELTAS * CICLO + 24
    return {
      dura,
      pintar(p, t) {
        const visto = Math.min(1, t / 10, (dura - t) / 10)
        const k = t < VUELTAS * CICLO ? t % CICLO : 0
        const lejos = 46 + (Math.floor(t / CICLO) % VUELTAS) * 9
        pisar(p, amo(k > 8 && k < 18 ? 'saluda' : 'quieto'), x, visto)
        const mano = x + 5
        // La pelota sale en parábola y bota dos veces.
        let bola = { x: mano, y: SUELO - 4 }
        if (k >= 14 && k < 50) {
          const v = Math.min(1, (k - 14) / 26)
          const alto = v < 0.6 ? Math.sin((v / 0.6) * Math.PI) * 13 : v < 0.85 ? Math.sin(((v - 0.6) / 0.25) * Math.PI) * 5 : Math.sin(((v - 0.85) / 0.15) * Math.PI) * 2
          bola = { x: mano + v * lejos, y: SUELO - alto }
        }
        const va = k < 18 ? 0 : k < 50 ? Math.min(1, (k - 18) / 30) : Math.max(0, 1 - (k - 54) / 36)
        const px = mano + 4 + va * (lejos - 8)
        if (va === 0) pisar(p, sentado, px, visto)
        else {
          const vuelve = k >= 50
          pisar(p, corre[Math.floor(t / 2) % 2]![vuelve ? 1 : 0]!, px, 1, Math.floor(t / 2) % 2)
          if (vuelve) bola = { x: px - 1, y: SUELO - 3 }
        }
        if (visto > 0.6) for (const [i, j] of [[0, 0], [1, 0], [0, -1], [1, -1]] as const) p.punto(bola.x + i, bola.y + j, pelota)
      },
    }
  },
}
export default perro
