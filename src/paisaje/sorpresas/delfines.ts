import { PLAYA } from '../elenco'
import { colorear, conBorde, dibujo } from '../dibujos'
import { empaquetar, hex } from '../rejilla'
import { DELFIN } from '../retratos'
import type { Sorpresa } from '../sorpresa'

const COLORES = { d: '#8fb2c9', w: '#d6e6ea', k: '#1d2b3a' }
const [SUBE, PLANO, BAJA] = [
  '..........dd.\n........ddddd\n......dddkdw.\n...d.dddddw..\n....ddddww...\n...ddddw.....\nd.dddd.......\ndddd.........\n.dd..........',
  '.....dd......\n....dddddd...\n..ddddddddkd.\n.dddwwwwwdddd\nddd.....wwww.\nd.d..........',
  '.dd..........\ndddd.d.......\nd.dddddd.....\n...ddddddd...\n....wwddddd..\n......wwdkdd.\n........wwddd\n..........ddd',
].map((a) => conBorde(dibujo(a, COLORES), '#16364f')) as [ReturnType<typeof dibujo>, ReturnType<typeof dibujo>, ReturnType<typeof dibujo>]

const delfines: Sorpresa = {
  id: 'delfines', nombre: 'Delfines en la bahía', nivel: 'raro', retrato: DELFIN, arriba: 78,
  puede: (m) => m.tiempo !== 'tormenta',
  montar({ ancho, origen, tinte }) {
    const poses = [SUBE, PLANO, BAJA].map((d) => colorear(d, tinte))
    const espuma = empaquetar(tinte(hex('#f2fbfa')))
    const AGUA = 121
    // A la derecha del letrero de la fecha.
    const desde = Math.min(ancho - 90, 165)
    const SALTO = 30
    const dura = Math.ceil(((ancho - desde) / 34) * SALTO) + 40
    return {
      dura,
      pintar(p, t) {
        for (let i = 0; i < 3; i++) {
          const suyo = t - i * 9
          if (suyo < 0) continue
          const salto = Math.floor(suyo / SALTO)
          const k = (suyo % SALTO) / SALTO
          const x = desde + salto * 34 + k * 26 - i * 5
          if (x > ancho) continue
          // Delante de la playa saltan mar adentro, y se van acercando a ese sitio poco a poco.
          const cerca = Math.max(0, PLAYA - 40 - (desde + salto * 34 + origen))
          const agua = Math.min(AGUA + (i % 2) * 5, Math.round(112 + (i % 2) * 2 + cerca * 0.12))
          if (k < 0.72) {
            const v = k / 0.72
            const y = agua - Math.sin(v * Math.PI) * 15
            const pose = poses[v < 0.36 ? 0 : v < 0.62 ? 1 : 2]!
            // Lo que queda por debajo del agua no se ve.
            for (let b = 0; b < pose.alto; b++) for (let a = 0; a < pose.ancho; a++) {
              const color = pose.datos[b * pose.ancho + a]!
              if (color && y + b - 4 < agua) p.punto(x + a, y + b - 4, color)
            }
          }
          for (const [en, donde] of [[0.04, 4], [0.68, 24]] as const) {
            const e = k - en
            if (e < 0 || e > 0.26) continue
            for (let n = -2; n <= 2; n++) p.punto(desde + salto * 34 + donde - i * 5 + n * (1 + e * 14), agua - Math.sin((e / 0.26) * Math.PI) * (5 - Math.abs(n)), espuma)
          }
        }
      },
    }
  },
}
export default delfines
