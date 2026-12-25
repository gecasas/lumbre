import { colorear, conBorde, dibujo } from '../dibujos'
import { CALZADA, paleta, paso, persona, pisar, vecino } from '../elenco'
import type { Sorpresa } from '../sorpresa'

const bus = (luces: boolean) => dibujo(
  `
.wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww.
wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww
wvvvvwvvvvwvvvvwddddwvvvvwvvvvwddddwvvvv
wvvvvwvvvvwvvvvwddddwvvvvwvvvvwddddwvvvv
wvvvvwvvvvwvvvvwddddwvvvvwvvvvwddddwvvvv
waaaaaaaaaaaaaawddddwaaaaaaaaawddddwaaaa
aaaaaaaaaaaaaaawddddwaaaaaaaaawddddwaaaF
raaaannnnaaaaaawddddwaaaaaaaaannnnaaaaaF
aaaanngnnaaaaaaaaaaaaaaaaaaaanngnnaaaaaa
....nggnn....................nggnn......
.....nnn......................nnn.......`,
  { w: '#f4f1e6', a: '#2f6f9f', v: luces ? '#ffe0a0' : '#5f7f95', d: luces ? '#f4c878' : '#7f9fb0', n: '#26242e', g: '#a8adb4', r: '#d8483f', F: luces ? '#fff2c0' : '#e8e2c8' })

const autobus: Sorpresa = {
  id: 'autobus', nombre: 'El autobús', nivel: 'cotidiano', zona: 'paseo', porLaCalle: true, retrato: conBorde(bus(false)), arriba: 82,
  puede: (m) => m.hora >= 6 || m.hora < 1,
  montar(l) {
    const capa = colorear(bus(l.noche), l.tinte)
    // De noche, las ventanillas y los faros van encendidos.
    const luz = paleta(l, 0.9)('#ffe0a0')
    const baja = [persona(l, vecino(l, 1)), persona(l, vecino(l, 2))]
    const parada = 548 - l.origen
    const [LLEGA, ESPERA, SALE] = [96, 58, 110]
    const dura = LLEGA + ESPERA + SALE
    return {
      dura,
      pintar(p, t) {
        const k = Math.min(1, t / LLEGA)
        const s = Math.max(0, t - LLEGA - ESPERA)
        const x = Math.round(parada - (parada + 44) * (1 - k) ** 1.6 + (s / SALE) ** 1.7 * (l.ancho - parada + 44))
        const mueve = t < LLEGA - 8 || s > 0
        p.poner(capa, x, CALZADA - 10 - (mueve && t % 14 < 2 ? 1 : 0))
        if (l.noche) for (const [a, b] of [[1, 4], [6, 9], [11, 14], [21, 24], [26, 29], [36, 39]] as const) for (let i = a; i <= b; i++) for (let j = 2; j < 5; j++) p.punto(x + i, CALZADA - 10 + j, luz)
        // Dos se bajan y se van cada uno por su lado.
        for (const [i, quien] of baja.entries()) {
          const v = t - LLEGA - 8 - i * 14
          if (v < 0 || v > 100) continue
          pisar(p, quien(v < 6 ? 'quieto' : paso(t), i === 0), parada + 16 + (i ? 1 : -1) * Math.max(0, v - 6) * 0.35, Math.min(1, (100 - v) / 14))
        }
      },
    }
  },
}
export default autobus
