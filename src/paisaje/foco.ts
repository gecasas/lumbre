/** Una señal en el cielo: un haz de puntos que acaba en un disco con una figura. */
import { crearCapa, empaquetar, umbral, type Capa, type Rgb } from './rejilla'
import { presencia, type Numero } from './sorpresa'

interface Foco {
  desde: readonly [x: number, y: number]
  hacia: readonly [x: number, y: number]
  figura: Capa
  disco: Rgb
  borde: Rgb
  /** Opaco: el haz se hace con puntos sueltos. */
  haz: Rgb
}
export function crearFoco({ desde: [X, Y], hacia, figura, disco, borde, haz }: Foco): Numero {
  const redondo = crearCapa(43, 25, (x, y) => {
    const d = Math.hypot((x - 21) / 20, (y - 12) / 11)
    return d < 0.82 ? disco : d < 1.05 && (1.1 - d) * 3 > umbral(x, y) ? borde : null
  })
  const HAZ = empaquetar(haz)
  const dura = 12 * 24
  return {
    dura,
    pintar(p, t) {
      const brillo = presencia(t, dura, 18)
      const cx = hacia[0] + Math.sin(t * 0.03) * 9
      const cy = hacia[1] + Math.sin(t * 0.021) * 2
      for (let n = 0; n <= 60; n++) {
        const k = n / 60
        const x = X + (cx - X) * k
        const y = Y + (cy - Y) * k
        const abre = 1 + k * 9
        for (let j = -abre; j <= abre; j++) if (umbral(Math.round(x), Math.round(y + j)) < 0.55 * brillo) p.punto(x, y + j, HAZ, true)
      }
      p.poner(redondo, cx - 21, cy - 12, { presencia: brillo, detras: true })
      p.poner(figura, cx - figura.ancho / 2, cy - figura.alto / 2, { presencia: brillo, detras: true })
    },
  }
}
