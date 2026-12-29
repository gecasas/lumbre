import { colorear, dibujo } from '../dibujos'
import { marLibre, paleta, salpica, tramo } from '../elenco'
import { GAVIOTA } from '../retratos'
import { deDia, seco, type Sorpresa } from '../sorpresa'

const COLORES = { g: '#fbf7ea', d: '#7d8c9a', n: '#2c3448', o: '#e8a03c', f: '#8fb2c9' }
const VUELA = ['n.....n\ngd...dg\n.ggggg.\n..ggg.o', '.......\n..ggg..\nngdgdgn\n..ggg.o', '..ggg.o\n.ggggg.\ngd...dg\nn.....n'].map((a) => dibujo(a, COLORES))
const FLOTA = dibujo('...gg.\nn.ggoo\nddggg.\n.gggg.', COLORES)
const PICA = dibujo('n..n\ndgg.\n.ggd\n..gn\n...o', COLORES)

const gaviotas: Sorpresa = {
  id: 'gaviotas', nombre: 'Gaviotas de pesca', nivel: 'cotidiano', zona: 'mar', retrato: GAVIOTA, arriba: 44,
  puede: (m) => deDia(m) && seco(m),
  montar(l) {
    const vuela = VUELA.map((d) => [false, true].map((r) => colorear(d, l.tinte, r)))
    const flota = [false, true].map((r) => colorear(FLOTA, l.tinte, r))
    const pica = colorear(PICA, l.tinte)
    const color = paleta(l)
    const mar = marLibre(l)
    const centro = (mar.desde + mar.hasta) / 2
    const dura = 12 * 28
    // Una llega, se tira en picado, saca un pez y se queda flotando; las otras dos miran.
    const aves = [0, 1, 2].map((i) => ({ x: centro - 34 + i * 32, agua: 108 + ((i * 5) % 9), llega: 10 + i * 34, seVa: dura - 60 + i * 12 }))
    return {
      dura,
      pintar(p, t) {
        for (const [i, a] of aves.entries()) {
          if (t < a.llega) continue
          const k = t - a.llega
          const ala = Math.floor(t / 2 + i) % 4
          const cuadro = vuela[ala === 3 ? 1 : ala]!
          if (k < 40) p.poner(cuadro[0]!, a.x - 90 + k * 2.2, 62 + Math.sin(k * 0.2) * 3, { presencia: Math.min(1, k / 6) })
          else if (k < 50) p.poner(pica, a.x - 1, 62 + (k - 40) ** 2 * 0.46)
          else if (t < a.seVa) {
            const y = a.agua - 3 + (Math.sin(t * 0.12 + i) > 0.3 ? 1 : 0)
            if (k > 54) p.poner(flota[Math.floor(t / 60 + i) % 2]!, a.x, y)
            // El pez se le escurre un rato en el pico.
            if (k > 54 && k < 90) for (let n = 0; n < 2; n++) p.punto(a.x + (Math.floor(t / 60 + i) % 2 ? -1 : 6), y + 1 + n + (t % 6 < 3 ? 0 : 1), color(COLORES.f))
            for (let n = 0; n < 6; n++) if ((n + Math.floor(t / 6)) % 3) p.punto(a.x + n, a.agua + 1, color('#cfe6ee'))
          } else {
            const v = t - a.seVa
            p.poner(cuadro[0]!, a.x + v * 1.6, a.agua - 4 - v * 1.5 * tramo(v, 0, 10), { presencia: Math.min(1, (dura - t) / 8) })
          }
          salpica(p, a.x + 2, a.agua, k - 50, color('#f2fbfa'), 1.2)
        }
      },
    }
  },
}
export default gaviotas
