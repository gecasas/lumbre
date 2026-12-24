import { colorear, dibujo } from '../dibujos'
import { crearCapa, umbral } from '../rejilla'
import { presencia, type Sorpresa } from '../sorpresa'

const PEZ = `
....ddddd....d
..ddddddddd.dd
dd.dddddddddd.
ddddddddddddd.
..ddddddddddd.
....ddddd...dd`
const boqueron = dibujo(PEZ, { d: '#4b587c' })
const retrato = dibujo(
  `
......LLLLLL......
...LLLLLLLLLLLL...
..LLLLdddddLLLdL..
.LLLdddddddddLddL.
.LddLddddddddddLL.
.LdddddddddddddLL.
.LLLdddddddddddLL.
..LLLLdddddLLLdd..
...LLLLLLLLLLLL...
......LLLLLL......`,
  { L: '#fff2b8', d: '#4b587c' },
)

const foco: Sorpresa = {
  id: 'foco', nombre: 'La señal del boquerón', frecuencia: 'semanal', retrato, arriba: 0,
  puede: (m) => m.noche && ['despejado', 'nuboso', 'cubierto'].includes(m.tiempo),
  montar({ origen }) {
    const disco = crearCapa(43, 25, (x, y) => {
      const d = Math.hypot((x - 21) / 20, (y - 12) / 11)
      return d < 0.82 ? [255, 242, 184] : d < 1.05 && (1.1 - d) * 3 > umbral(x, y) ? [214, 205, 178] : null
    })
    const pez = colorear(boqueron)
    // El haz sale del castillo y se abre hacia la nube.
    const [X, Y] = [614 - origen, 46]
    const dura = 12 * 24
    return {
      dura,
      pintar(p, t) {
        const brillo = presencia(t, dura, 18)
        const cx = X - 62 + Math.sin(t * 0.03) * 9
        const cy = 17 + Math.sin(t * 0.021) * 2
        for (let n = 0; n <= 60; n++) {
          const k = n / 60
          const x = X + (cx - X) * k
          const y = Y + (cy - Y) * k
          const abre = 1 + k * 9
          for (let j = -abre; j <= abre; j++) if (umbral(Math.round(x), Math.round(y + j)) < 0.55 * brillo) p.punto(x, y + j, HAZ, true)
        }
        p.poner(disco, cx - 21, cy - 12, { presencia: brillo, detras: true })
        p.poner(pez, cx - 7, cy - 3, { presencia: brillo, detras: true })
      },
    }
  },
}
/** Amarillo pálido, opaco: el haz se hace con puntos sueltos. */
const HAZ = new Uint32Array(new Uint8ClampedArray([226, 218, 180, 255]).buffer)[0]!
export default foco
