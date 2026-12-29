import { colorear, dibujo } from '../dibujos'
import { persona, pisar, SUELO, vecino, type Pose } from '../elenco'
import { PARAGUAS } from '../retratos'
import type { Sorpresa } from '../sorpresa'

const COLORES = { u: '#d8483f', r: '#a8302c', m: '#3e4a59' }
const ABIERTO = dibujo('...u...\n.uuruu.\nuururuu\n...m...\n...m...\n..mm...', COLORES)
const GIRO = [ABIERTO, dibujo('.uu...\nuuu...\nruummm\nuur..m\nruu...\n.uu...', COLORES), dibujo('..mm...\n...m...\n...m...\nuururuu\n.uuruu.\n...u...', COLORES), dibujo('...uu.\n...uuu\nmmmuur\nm..ruu\n...uur\n...uu.', COLORES)]

const paraguas: Sorpresa = {
  id: 'paraguas', nombre: 'Un paraguas a la fuga', nivel: 'cotidiano', zona: 'paseo', retrato: PARAGUAS, arriba: 40,
  puede: (m) => ['viento', 'lluvia', 'tormenta'].includes(m.tiempo) && m.hora >= 8,
  montar(l) {
    const giros = GIRO.map((d) => colorear(d, l.tinte))
    const quien = persona(l, vecino(l, 6))
    const x0 = 474 - l.origen
    const [SUELTA, VUELA] = [60, 150]
    const dura = SUELTA + VUELA + 50
    return {
      dura,
      pintar(p, t) {
        const visto = Math.min(1, t / 10, (dura - t) / 12)
        const v = Math.max(0, Math.min(VUELA, t - SUELTA))
        const fin = 104
        // Vuela a saltos: el aire lo sube, lo suelta y lo vuelve a subir, hasta que lo alcanza.
        const ux = x0 + t * 0 + Math.min(t, SUELTA) * 0.2 + (v / VUELA) ** 0.8 * fin
        const uy = SUELO - 11 - Math.abs(Math.sin((v / VUELA) * Math.PI * 2.5)) * (34 - v * 0.14)
        const corre = t > SUELTA + 6 && v < VUELA
        const x = x0 + Math.min(t, SUELTA) * 0.2 + Math.min(fin - 2, Math.max(0, t - SUELTA - 6) * 0.68)
        const pose: Pose = corre ? (Math.floor(t / 2) % 2 ? 'corre' : 'corre2') : v > 0 && v < VUELA ? 'brazos' : 'saluda'
        pisar(p, quien(pose), x, visto)
        const suelto = v > 0 && v < VUELA
        p.poner(giros[suelto ? Math.floor(v / 7) % 4 : 0]!, suelto ? ux : x, suelto ? uy : SUELO - 11, { presencia: visto })
      },
    }
  },
}
export default paraguas
