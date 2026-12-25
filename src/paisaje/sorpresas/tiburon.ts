import { colorear, conBorde, dibujo } from '../dibujos'
import { pisar, salpica, SUELO, tramo, vecino, persona } from '../elenco'
import { AGUA, crearPescador, TIRA } from '../pesca/escena'
import type { Sorpresa } from '../sorpresa'

const COLORES = { g: '#6f8596', s: '#4f6474', w: '#eef2f0', k: '#1b2230', r: '#b8403c', d: '#ffffff' }
/** Salta en diagonal, con la boca abierta. */
const SALTA = dibujo(
  `
................ggg.....
..............ggggggg...
.............ggggkgggg..
......s.....ggggggggggg.
.....ss....ggggsgggdrrd.
.....sss..ggggsggggrrr..
......sssgggggsggdrrr...
.......ggggggggggwrrd...
......gggggggggwwwwdww..
.....ggggggggwwwwwwww...
....gggggggwwwwww.......
...ggggggwwwwssw........
..gggggwwww..sss........
.gggggww......ss........
ggggg...................
g.ggg...................
..gg....................
..g.....................`, COLORES)
const ALETA = dibujo('...s.\n..ss.\n.sgg.\nsgggg', COLORES)

const tiburon: Sorpresa = {
  id: 'tiburon', nombre: 'El pescador y el tiburón', nivel: 'raro', retrato: conBorde(SALTA), arriba: 70, tambien: () => ['pescador'],
  puede: (m) => m.hora >= 8 && m.hora < 23 && m.tiempo !== 'tormenta',
  montar(l) {
    const e = crearPescador(l)
    const { x, quien, color } = e
    const salta = colorear(conBorde(SALTA, '#26323f'), l.tinte)
    const aletas = [false, true].map((r) => colorear(ALETA, l.tinte, r))
    const mirones = [1, 2, 3].map((i) => persona(l, vecino(l, i + 10)))
    const blanco = color('#f2fbfa')
    // Tira y afloja, salta el tiburón, el hilo se rompe y se queda rondando.
    const [LUCHA, SALTO, RONDA] = [110, 34, 190]
    const dura = TIRA + LUCHA + SALTO + RONDA
    return {
      dura,
      pintar(p, t) {
        const visto = Math.min(1, (dura - t) / 14)
        // La gente se acerca a mirar cuando ve la aleta.
        for (const [i, m] of mirones.entries()) {
          const v = tramo(t, TIRA + 20 + i * 12, TIRA + 70 + i * 12)
          if (v <= 0) continue
          const asustado = t > TIRA + LUCHA && t < TIRA + LUCHA + 60
          pisar(p, m(asustado ? 'brazos' : v < 1 ? (t % 8 < 4 ? 'anda' : 'anda2') : 'senala'), x - 24 - i * 6 - (1 - v) * 30 - (asustado ? 3 : 0), Math.min(v * 3, visto))
        }
        if (t < TIRA) return e.espera(p, t)
        const k = t - TIRA
        pisar(p, e.cubo, x - 7 + (k > LUCHA + 8 ? -4 : 0), visto)
        if (k < LUCHA) {
          // Lo arrastra hasta el borde, él se echa atrás y vuelve a arrastrarlo.
          const tira = Math.round(Math.sin(k * 0.12) * 4)
          const ax = x + 24 + Math.sin(k * 0.09) * 14
          pisar(p, quien(k % 6 < 3 ? 'corre' : 'corre2', true), x + tira)
          e.cana(p, x + tira, 8 + (k % 4 < 2 ? 1 : 0), [ax + 2, AGUA + 2])
          const mira = Math.cos(k * 0.09) > 0
          p.poner(aletas[mira ? 0 : 1]!, ax, AGUA - 1)
          for (let n = 1; n < 7; n++) if ((n + k) % 3) p.punto(ax + (mira ? -n * 2 : 4 + n * 2), AGUA + 3, blanco)
          return
        }
        const q = k - LUCHA
        if (q < SALTO) {
          const v = q / SALTO
          const [sx, sy] = [x + 28 - v * 22, AGUA + 4 - Math.sin(v * Math.PI) * 30]
          // Se cae de culo del susto y pierde el sombrero.
          pisar(p, quien(q < 8 ? 'brazos' : 'culo', true), x - Math.min(8, q))
          for (let b = 0; b < salta.alto; b++) for (let a = 0; a < salta.ancho; a++) {
            const c = salta.datos[b * salta.ancho + a]!
            // Lo que aún está debajo del agua no se ve.
            if (c && sy + b < AGUA + 3) p.punto(sx + a, sy + b, c)
          }
          salpica(p, x + 34, AGUA + 2, q, blanco, 2)
          return
        }
        const r = q - SALTO
        for (const d of [-6, 2, 10]) salpica(p, x + 16 + d, AGUA + 3, r - Math.abs(d) / 3, blanco, 2.4)
        // Se levanta, enseña el tamaño con los brazos y la aleta se aleja.
        const pose = r < 44 ? 'culo' : r % 40 < 26 ? 'brazos' : 'senala'
        pisar(p, quien(pose, pose === 'culo'), x - 8, visto)
        if (r > 24) {
          const ax = x + 14 + (r - 24) * 0.55 + Math.sin(r * 0.08) * 5
          p.poner(aletas[0]!, ax, AGUA + 2, { presencia: Math.min(1, (r - 24) / 10, (RONDA - r) / 40) })
          for (let n = 1; n < 6; n++) if ((n + r) % 3) p.punto(ax - n * 2, AGUA + 6, blanco)
        }
        // El sombrero flota en el agua.
        if (r > 6) for (let n = 0; n < 4; n++) p.punto(x + 10 + n, AGUA + 6 + (Math.sin(t * 0.15) > 0 ? 1 : 0) - (n === 1 || n === 2 ? 1 : 0), color('#e6cc96'))
        if (r < 60) for (const j of [0, 1, 2, 4]) p.punto(x - 6, SUELO - 12 + j, color('#fff2c0'))
      },
    }
  },
}
export default tiburon
