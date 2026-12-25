import { colorear, conBorde, dibujo } from '../dibujos'
import { CALZADA, paleta, persona, SUELO, tramo } from '../elenco'
import { suerte } from '../rejilla'
import { seco, type Sorpresa } from '../sorpresa'
import { arteCoche, coche, crearHelicoptero, rodar } from '../vehiculos'

/** Las luces cambian de lado cada diez fotogramas: poco más de un ciclo cada segundo y medio. */
const LUZ = 10

const persecucion: Sorpresa = {
  id: 'persecucion', nombre: 'La persecución', nivel: 'raro', formas: ['sola', 'con helicóptero'], tambien: (f) => (f ? ['helicoptero'] : []), porLaCalle: true, retrato: conBorde(arteCoche('turismo', '#2f5f9f', '#fbf3e6')), arriba: 0,
  puede: (m) => seco(m) && m.hora >= 9,
  montar(l) {
    const furgo = coche(l, 'furgoneta', '#7a5a48', '#e2b25e')
    const patrullas = [coche(l, 'turismo', '#2f5f9f'), coche(l, 'turismo', '#2f5f9f')]
    const [color, viva] = [paleta(l), paleta(l, 1)]
    const [ladron, guardia, otra] = [persona(l, { p: '#1d1a24', c: '#e8b48c', t: '#efe6d2', b: '#1d1a24' }), persona(l, { p: '#1f3f70', c: '#c98d66', t: '#2f5f9f', b: '#1f2f50' }), persona(l, { p: '#1f3f70', c: '#f0c8a4', t: '#2f5f9f', b: '#1f2f50' })]
    const saco = colorear(dibujo('.m.\nsss\nsms\nsss', { s: '#e2c88f', m: '#6b4630' }), l.tinte)
    const farola = 700 - l.origen
    const averia = 520 - l.origen
    // De izquierda a derecha, vuelta por detrás de la Farola, y al regresar la furgoneta se queda tirada.
    const IDA = Math.ceil((farola + 130) / 3.6)
    const [REGRESA, MIRA, MANOS] = [70, 40, 130]
    const T = [IDA, IDA + REGRESA, IDA + REGRESA + MIRA, IDA + REGRESA + MIRA + MANOS] as const
    const dura = T[3] + 90
    const van = (t: number) => (t < T[0] ? { x: -30 + t * 3.6, s: 1 as const } : { x: farola - (farola - averia) * (1 - (1 - tramo(t, T[0], T[1])) ** 1.8), s: -1 as const })
    const detras = (i: number, t: number) => {
      if (t < T[0]) return { x: -30 - 34 - i * 24 + t * 3.6 + Math.sin(t * 0.1 + i) * 4, s: 1 as const }
      if (i === 0) return { x: farola + 40 - (farola + 40 - averia - 24) * (1 - (1 - tramo(t, T[0] + 8, T[1] + 22)) ** 1.6), s: -1 as const }
      // La segunda viene de frente y le corta el paso.
      return { x: -30 + (averia - 30 + 30) * (1 - (1 - tramo(t, T[1] - 20, T[1] + 26)) ** 1.6), s: 1 as const }
    }
    const heli = l.forma === 1 ? crearHelicoptero(l, (t) => {
      const sigue = Math.min(van(t).x, l.ancho - 40)
      const fuera = tramo(t, T[3], dura)
      return { x: sigue * tramo(t, 0, 50) - 44 * (1 - tramo(t, 0, 50)) - 20 + fuera ** 2 * (l.ancho - averia + 60), y: 24 + Math.sin(t * 0.08) * 3 }
    }, (t) => (t > 40 && t < T[3] ? { x: van(t).x + 8, y: 90 } : null)) : null
    return {
      dura,
      pintar(p, t) {
        const f = van(t)
        const marcha = Math.max(0, t - T[3])
        // Los billetes que va perdiendo.
        if (t < T[1]) for (let n = 0; n < 7; n++) {
          const k = (t + n * 6) % 42
          const a = van(Math.max(0, t - k))
          if (t > k && k < 36) p.punto(a.x + (a.s > 0 ? 0 : 16) + Math.sin(k * 0.4 + n) * 3, 84 - Math.sin((k / 36) * Math.PI) * 9 * suerte(n, 4) + k * 0.28, color(n % 2 ? '#8fd09a' : '#d8f0cc'))
        }
        // Al final se la llevan también.
        const [vx, huye] = [f.x - marcha ** 1.6 * 0.22, t < T[1] || marcha > 0]
        rodar(p, furgo, vx, f.s, t, huye)
        // El motor echa humo: hasta aquí ha llegado.
        if (t > T[1] - 10 && marcha < 6) for (let n = 0; n < 8; n++) {
          const k = (t * 0.7 + n * 5) % 40
          p.punto(f.x + 1 + Math.sin(k * 0.2 + n) * 3, CALZADA - 5 - k * 0.6, color(k < 16 ? '#8d8d96' : '#c4c6cc'))
        }
        patrullas.forEach((c, i) => {
          const d = detras(i, t)
          const x = d.x + (marcha ? d.s * marcha ** 1.6 * 0.22 : 0)
          rodar(p, c, x, d.s, t + i * 3, t < T[1] || marcha > 0)
          const turno = Math.floor((t + i * 5) / LUZ) % 2
          for (const [k, tono] of [[0, '#ff5a4a'], [1, '#5aa0ff']] as const) for (let n = 0; n < 2; n++) p.punto(x + 6 + k * 2 + n, CALZADA - 6 - ((t < T[1] || marcha > 0) && (t + i * 3) % 7 < 2 ? 1 : 0), turno === k ? viva(tono) : color('#3a3444'))
        })
        if (t < T[2] || marcha > 40) return heli?.(p, t)
        // Sale con las manos en alto, suelta el saco y se lo llevan.
        const visto = Math.min(1, (t - T[2]) / 8, (40 - marcha) / 10)
        const pone = (capa: ReturnType<typeof ladron>, x: number, sube = 0) => p.poner(capa, x, SUELO - 1 - capa.alto - sube, { presencia: visto })
        pone(ladron('brazos'), averia - 7, (t % 30 < 4 ? 1 : 0))
        p.poner(saco, averia - 1, SUELO - 5, { presencia: visto })
        pone(guardia('senala'), averia - 16)
        pone(otra('senala', true), averia + 19)
        heli?.(p, t)
      },
    }
  },
}
export default persecucion
