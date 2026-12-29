import { colorear, dibujo } from '../dibujos'
import { umbral } from '../rejilla'
import { OVNI } from '../retratos'
import type { Sorpresa } from '../sorpresa'

const PLATO = `
.......ccccccc.......
.....ccwwccccccc.....
.....cwccccccccc.....
..sssssssssssssssss..
ssAsssBsssAsssBsssAss
.mmmmmmmmmmmmmmmmmmm.
...mmmmmmmmmmmmmmm...
.......YYYYYYY.......`
const COLORES = { c: '#7fd6c8', w: '#e6fff8', s: '#c9ced8', m: '#7d8496', Y: '#d8ff9a' }
const LUCES = [{ A: '#ff7a6a', B: '#ffe07a' }, { A: '#ffe07a', B: '#ff7a6a' }].map((l) => dibujo(PLATO, { ...COLORES, ...l }))
const OVEJA = dibujo('.www.k\nwwwwkk\nwwwww.\n.k.k..', { w: '#f7f3e6', k: '#33302e' })
const RAYO = new Uint32Array(new Uint8ClampedArray([206, 246, 150, 255]).buffer)[0]!

const ovni: Sorpresa = {
  id: 'ovni', nombre: 'Un ovni despistado', nivel: 'muy-raro', retrato: OVNI, arriba: 0,
  puede: (m) => m.noche && m.tiempo !== 'niebla' && m.tiempo !== 'tormenta',
  montar({ ancho, origen, tinte }) {
    // De noche el metal refleja sus propias luces: no se oscurece tanto como la ciudad.
    const plato = LUCES.map((d) => colorear(d))
    const oveja = colorear(OVEJA, tinte)
    const monte = 566 - origen
    const [LLEGA, SUBE, PIENSA, BAJA, SALE] = [70, 80, 40, 60, 44]
    const dura = LLEGA + SUBE + PIENSA + BAJA + SALE
    const [CIELO, SUELO] = [24, 72]
    return {
      dura,
      pintar(p, t) {
        const quieto = t - LLEGA
        const huye = t - (dura - SALE)
        const llegando = Math.min(1, t / LLEGA)
        const x = huye > 0 ? monte + huye ** 2 * (ancho / 1300) : -30 + (monte + 30) * (1 - (1 - llegando) ** 2)
        const y = CIELO + Math.sin(t * 0.13) * 2 - (huye > 0 ? huye * 0.4 : 0)
        if (quieto > 0 && huye <= 0) {
          for (let f = Math.round(y) + 8; f < SUELO + 4; f++) {
            const abre = 3 + (f - y) * 0.14
            for (let j = -abre; j <= abre; j++) if (umbral(Math.round(x + j), f + Math.floor(t / 2)) < 0.4) p.punto(x + j, f, RAYO)
          }
          // Se lleva una oveja, se lo piensa y la devuelve.
          const sube = Math.min(1, quieto / SUBE) - Math.max(0, Math.min(1, (quieto - SUBE - PIENSA) / BAJA))
          p.poner(oveja, x - 3, SUELO - sube * (SUELO - y - 11))
        }
        p.poner(plato[Math.floor(t / 5) % 2]!, x - 10, y)
      },
    }
  },
}
export default ovni
