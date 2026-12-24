import type { Dibujo } from '../dibujos'
import { azar, empaquetar, hex } from '../rejilla'
import type { Sorpresa } from '../sorpresa'

const TONOS = [['#fff2b8', '#ffb454'], ['#ff9a9a', '#e8504c'], ['#b8ffd8', '#4fc79a'], ['#c8e4ff', '#6f9df0'], ['#ffd0ea', '#e070b0']]
const retrato: Dibujo = (() => {
  const filas = Array.from({ length: 19 }, () => Array<string>(19).fill('.'))
  for (let i = 0; i < 12; i++) for (const [r, letra] of [[2, 'A'], [4, 'A'], [6, 'B'], [8, 'B']] as const) filas[Math.round(9 + Math.sin((i / 12) * 2 * Math.PI) * r)]![Math.round(9 + Math.cos((i / 12) * 2 * Math.PI) * r)] = letra
  return { ancho: 19, alto: 19, filas: filas.map((f) => f.join('')), colores: { A: hex('#fff2b8'), B: hex('#ff8f55') } }
})()

const fuegos: Sorpresa = {
  id: 'fuegos', nombre: 'Fuegos por 100 días de racha', frecuencia: 'logro', retrato, arriba: 0,
  puede: (m) => m.cienDias && m.noche,
  montar({ ancho }) {
    const rnd = azar(100)
    const colores = TONOS.map((par) => par.map((c) => empaquetar(hex(c))))
    const [SUBE, ABRE] = [16, 34]
    const cohetes = Array.from({ length: 30 }, (_, i) => ({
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
  },
}
export default fuegos
