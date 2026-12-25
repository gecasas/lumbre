/** Fuegos artificiales. Suben, se abren y caen reflejados en el mar. Menos de dos por segundo: nunca parpadean. */
import { azar, empaquetar, hex } from './rejilla'
import type { Numero } from './sorpresa'

const TONOS = [['#fff2b8', '#ffb454'], ['#ff9a9a', '#e8504c'], ['#b8ffd8', '#4fc79a'], ['#c8e4ff', '#6f9df0'], ['#ffd0ea', '#e070b0']]
/** De día, los colores vivos se ven y los claros no. */
const DE_DIA = [['#ffd84a', '#f08a2c'], ['#ff6a5a', '#c4302c'], ['#3fd08a', '#1f8a5a'], ['#4a7ae8', '#2a4a9c'], ['#f060a8', '#a83070']]

export function crearCohetes(ancho: number, cuantos: number, semilla: number, deDia = false): Numero {
  const rnd = azar(semilla)
  const colores = (deDia ? DE_DIA : TONOS).map((par) => par.map((c) => empaquetar(hex(c))))
  const [SUBE, ABRE] = [16, 34]
  const cohetes = Array.from({ length: cuantos }, (_, i) => ({
    sale: Math.round(i * 11 + rnd() * 6 - (i % 5 === 4 ? 9 : 0)), x: ancho * (0.14 + rnd() * 0.8), y: 14 + rnd() * 26, radio: 15 + rnd() * 14, color: colores[Math.floor(rnd() * colores.length)]!,
    chispas: Array.from({ length: 64 }, () => [rnd() * 2 * Math.PI, 0.35 + 0.65 * Math.sqrt(rnd())] as const),
  }))
  const dura = Math.max(...cohetes.map((c) => c.sale)) + SUBE + ABRE + 4
  return {
    dura,
    pintar(p, t) {
      for (const c of cohetes) {
        const k = t - c.sale
        if (k < 0 || k > SUBE + ABRE) continue
        if (k < SUBE) {
          const y = 92 - (92 - c.y) * (1 - (1 - k / SUBE) ** 2)
          for (let n = 0; n < 4; n++) p.punto(c.x, y + n * 2, c.color[n ? 1 : 0]!, true)
          continue
        }
        const e = (k - SUBE) / ABRE
        const abre = 1 - (1 - e) ** 3
        c.chispas.forEach(([angulo, lejos], n) => {
          // Se apagan de una en una.
          if (e > 0.45 && (n * 7) % 20 < (e - 0.45) * 38) return
          const x = c.x + Math.cos(angulo) * c.radio * lejos * abre
          const y = c.y + Math.sin(angulo) * c.radio * lejos * abre * 0.85 + e * e * 9
          const color = c.color[e < 0.35 ? 0 : 1]!
          p.punto(x, y, color, true)
          // Y se reflejan en el mar.
          if (n % 3 === 0) p.punto(x + Math.sin(n + t * 0.4), 100 + (92 - y) * 0.36, color)
        })
      }
    },
  }
}
