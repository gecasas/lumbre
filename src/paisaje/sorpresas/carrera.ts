import { conBorde } from '../dibujos'
import { CALZADA, paleta, persona, pisar, SUELO, suave, tramo, vecino } from '../elenco'
import { azar } from '../rejilla'
import { seco, type Sorpresa } from '../sorpresa'
import { arteCoche, coche, crearHelicoptero, rodar } from '../vehiculos'

const COLORES = ['#d8483f', '#2f7fd6', '#f0c04e', '#3fa860']

const carrera: Sorpresa = {
  id: 'carrera', nombre: 'Una carrera por el paseo', nivel: 'raro', formas: ['sola', 'con helicóptero'], tambien: (f) => (f ? ['helicoptero'] : []), porLaCalle: true, retrato: conBorde(arteCoche('deportivo', COLORES[0]!)), arriba: 0,
  puede: (m) => seco(m) && m.hora >= 10,
  montar(l) {
    const coches = COLORES.map((c) => coche(l, 'deportivo', c))
    const color = paleta(l)
    const farola = 700 - l.origen
    const salida = 470 - l.origen
    const juez = persona(l, vecino(l, 81))
    const publico = Array.from({ length: 9 }, (_, i) => ({ quien: persona(l, vecino(l, 90 + i)), x: 412 + i * 27 - l.origen + (i % 2) * 4 }))
    // Se colocan, bandera, ida hasta la Farola, vuelta y otra vez la meta.
    const [COLOCA, BANDERA] = [76, 34]
    const YA = COLOCA + BANDERA
    const IDA = Math.ceil((farola - salida) / 4.2) + 30
    const VUELTA = Math.ceil((farola + 60) / 4)
    const dura = YA + IDA + VUELTA + 70
    const donde = (i: number, t: number): { x: number; s: 1 | -1 } => {
      const puesto = salida - 24 - i * 20
      if (t < COLOCA) return { x: -30 - i * 20 + (puesto + 30 + i * 20) * suave(tramo(t, i * 4, COLOCA - 12 + i * 4)), s: 1 }
      if (t < YA + IDA) return { x: puesto + Math.max(0, t - YA - i * 2) ** 1.25 * (1.75 + [0, 0.12, 0.05, 0.2][i]!), s: 1 }
      // A la vuelta el orden ha cambiado: gana el amarillo.
      const orden = [2, 3, 0, 1][i]!
      return { x: farola + 10 + orden * 26 - (t - YA - IDA) * (4 + (orden === 0 ? 0.25 : 0)), s: -1 }
    }
    const heli = l.forma === 1 ? crearHelicoptero(l, (t) => {
      const lider = t < COLOCA ? salida : t < YA + IDA ? Math.min(donde(0, t).x, farola - 20) : Math.max(-40, donde(2, t).x)
      return { x: (t < YA + IDA ? lider : lider) * Math.min(1, t / 60) - 40 * (1 - Math.min(1, t / 60)) - 10, y: 24 + Math.sin(t * 0.09) * 3 }
    }, (t) => (t > YA ? { x: donde(t < YA + IDA ? 0 : 2, t).x + 8, y: 90 } : null)) : null
    const rnd = azar(l.semilla)
    const confeti = Array.from({ length: 40 }, () => ({ x: (rnd() - 0.5) * 70, cae: 0.3 + rnd() * 0.4, sale: rnd() * 16, color: COLORES[Math.floor(rnd() * 4)]! }))
    const meta = YA + IDA + Math.ceil((farola + 10 - salida) / 4.25)
    return {
      dura,
      pintar(p, t) {
        for (const [i, g] of publico.entries()) {
          const anima = t > YA - 10 && (t + i * 5) % 16 < 8
          p.poner(g.quien(anima ? 'brazos' : 'quieto'), g.x, SUELO - 6 - (anima ? 1 : 0), { presencia: Math.min(1, t / 20, (dura - t) / 20) })
        }
        // La línea de meta, a cuadros, en el suelo y en la pancarta.
        const listo = Math.min(1, t / 14, (dura - t) / 14)
        if (listo > 0.5) {
          for (const lado of [-1, 16]) for (let y = 74; y < CALZADA; y++) p.punto(salida + lado, y, color('#5c5a66'))
          for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) p.punto(salida + i, 74 + j, color((Math.floor(i / 2) + Math.floor(j / 2)) % 2 ? '#1d1a24' : '#fbf3e6'))
        }
        for (let i = 3; i >= 0; i--) {
          const { x, s } = donde(i, t)
          const corre = t > YA
          rodar(p, coches[i]!, x, s, t + i * 3, t < COLOCA - 8 || corre)
          // Humo de las ruedas al arrancar y polvo después.
          const humo = t > COLOCA + 10 && t < YA + 14
          if (humo || corre) for (let n = 0; n < (humo ? 9 : 4); n++) p.punto(x + (s > 0 ? -2 - ((n * 5 + t * 3) % 12) : 19 + ((n * 5 + t * 3) % 12)), CALZADA - ((n * 7 + t) % (humo ? 6 : 3)), color(humo ? '#e8e8ea' : '#d9c8a4'))
        }
        // El de la bandera la baja y se aparta.
        if (t < YA + 24) pisar(p, juez(t > COLOCA && t < YA ? 'brazos' : 'quieto'), salida + 18, Math.min(1, t / 14, (YA + 24 - t) / 10))
        if (t > COLOCA && t < YA) for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) p.punto(salida + 22 + i, SUELO - 12 + j + Math.sin(i * 0.9 + t * 0.5), color((i + j) % 2 ? '#1d1a24' : '#fbf3e6'))
        for (const c of confeti) {
          const k = t - meta - c.sale
          if (k > 0 && k < 60) p.punto(salida + 8 + c.x * Math.min(1, k / 14) + Math.sin(k * 0.3 + c.x) * 2, 70 - Math.sin(Math.min(1, k / 20) * Math.PI) * 10 + k * c.cae, color(c.color))
        }
        heli?.(p, t)
      },
    }
  },
}
export default carrera
