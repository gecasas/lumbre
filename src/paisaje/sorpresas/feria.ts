import type { Dibujo } from '../dibujos'
import { empaquetar, hex } from '../rejilla'
import { presencia, type Sorpresa } from '../sorpresa'

const TONOS = ['#ff6f6a', '#ffd35c', '#6fe0a8', '#7fc4ff', '#ff9ad0', '#fff2c0']
const cabinas = (radio: number, giro: number) => Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * 2 * Math.PI + giro
  return [Math.cos(a) * radio, Math.sin(a) * radio] as const
})
/** La noria en pequeño, para el álbum. */
const retrato: Dibujo = (() => {
  const filas = Array.from({ length: 23 }, () => Array<string>(21).fill('.'))
  for (const [x, y] of cabinas(9, 0.3)) for (let k = 0; k <= 9; k++) filas[Math.round(10 + (y * k) / 9)]![Math.round(10 + (x * k) / 9)] = 'h'
  for (let y = 10; y < 23; y++) for (const lado of [-1, 1]) filas[y]![Math.round(10 + lado * (y - 10) * 0.5)] = 'm'
  cabinas(9, 0.3).forEach(([x, y], i) => { for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) filas[Math.min(22, Math.round(10 + y) + b)]![Math.min(20, Math.round(10 + x) + a)] = 'ABCDEF'[i % 6]! })
  return { ancho: 21, alto: 23, filas: filas.map((f) => f.join('')), colores: { h: hex('#c9ced8'), m: hex('#7d8496'), ...Object.fromEntries(TONOS.map((c, i) => ['ABCDEF'[i]!, hex(c)])) } }
})()

const feria: Sorpresa = {
  id: 'feria', nombre: 'La feria de agosto', frecuencia: 'fecha', retrato, arriba: 24,
  // Aproximado: la feria de Málaga cambia de días cada año, hacia mediados de agosto.
  puede: (m) => m.mes === 8 && m.dia >= 14 && m.dia <= 22 && m.noche,
  montar({ ancho, origen, tinte }) {
    const luces = TONOS.map((c) => empaquetar(hex(c)))
    const hierro = empaquetar(tinte(hex('#aeb6c4')))
    const cable = empaquetar(tinte(hex('#6b6562')))
    // En el collado que se vea entero.
    const cx = (355 - origen > 40 ? 355 : 484) - origen
    const cy = 56
    const R = 25
    const dura = 12 * 60
    return {
      dura,
      pintar(p, t) {
        const visto = presencia(t, dura, 24)
        const ya = (i: number) => (i % 10) / 10 < visto
        for (const lado of [-1, 1]) p.linea(cx, cy, cx + lado * 13, 92, hierro, true)
        const puestos = cabinas(R, t * 0.012)
        puestos.forEach(([x, y], i) => {
          if (!ya(i)) return
          p.linea(cx, cy, cx + x, cy + y, hierro, true)
          const [sx, sy] = puestos[(i + 1) % puestos.length]!
          for (let k = 0; k <= 5; k++) p.punto(cx + x + ((sx - x) * k) / 5, cy + y + ((sy - y) * k) / 5, luces[(i + k + Math.floor(t / 5)) % 6]!, true)
        })
        puestos.forEach(([x, y], i) => {
          if (ya(i)) for (let k = 0; k < 9; k++) p.punto(cx + x - 1 + (k % 3), cy + y + Math.floor(k / 3), luces[i % 6]!, true)
        })
        // Farolillos sobre el paseo, colgados de cuatro en cuatro.
        for (let x = 0; x < ancho; x += 6) {
          const mundo = x + origen
          if (mundo > 676 || (x / 6) % 10 >= visto * 10) continue
          const y = 79 + Math.round(Math.sin(((mundo % 42) / 42) * Math.PI) * 5)
          for (let k = 0; k < 6; k++) p.punto(x + k, 79 + Math.round(Math.sin((((mundo + k) % 42) / 42) * Math.PI) * 5), cable)
          for (let k = 0; k < 6; k++) p.punto(x + (k % 2), y + 1 + Math.floor(k / 2), luces[Math.floor(mundo / 6) % 6]!)
        }
      },
    }
  },
}
export default feria
