import { ala, estampar, pluma, retratar, type Punto, type Tonos } from '../plumas'
import { azar, empaquetar, hex, mezclar } from '../rejilla'
import type { Sorpresa } from '../sorpresa'

const FUEGO: Tonos = ['#8a2418', '#f07a2c', '#ffd35c']
const ORO: Tonos = ['#b8481e', '#ffc23c', '#fff2b0']
const LEJANAS: Tonos = ['#7a1f1a', '#c4502a', '#f0903c']
const COLORES = { d: '#8a2418', r: '#e0582a', o: '#f58e34', y: '#ffd35c', w: '#fff6d0', k: '#2a1016', p: '#f0c04e' }
/** Mira a la derecha. La cola nace a la izquierda. */
const CUERPO = `
.................y.y....
................yoyoy...
.................ooooo..
................oorkoop.
................ooooopp.
...............oooooo...
......rrrrrr..ooooyo....
...rrroooooorroooyyo....
..rroooooooooooyyyo.....
.rrooyoyoyoyyyyyyo......
..roooyyyyyyywyyo.......
....ooooyyyyyyo.........
.......oooooo...........
.........p..p...........
........pp.pp...........`.trim().split('\n').map((f, i) => (i ? f : '.'.repeat(17) + f))

function pintar(p: Punto, x: number, y: number, t: number, alza: number): void {
  // Cola larga: tres plumas que ondulan, cada una con su ojo de oro.
  for (const [i, giro] of [-0.3, 0.02, 0.32].entries()) {
    const curva = Math.sin(t * 0.12 + i) * 0.45
    const angulo = Math.PI - giro - 0.12
    pluma(p, x + 3, y + 9, angulo, 30 - Math.abs(giro) * 12, 1.8, i === 1 ? ORO : FUEGO, curva)
  }
  ala(p, x + 11, y + 7, { largo: 25, alza: alza * 0.9, mira: 1, plumas: 7, grueso: 1.5, tonos: LEJANAS, cobertoras: LEJANAS })
  estampar(p, { filas: CUERPO }, COLORES, x, y)
  ala(p, x + 9, y + 8, { largo: 30, alza, mira: 1, plumas: 9, grueso: 1.6, tonos: FUEGO, cobertoras: ORO })
}

const fenix: Sorpresa = {
  id: 'fenix', nombre: 'El ave fénix', nivel: 'muy-raro', arriba: 0,
  retrato: retratar(56, 46, (p) => pintar(p, 31, 26, 6, 0.95)),
  puede: (m) => !['lluvia', 'tormenta', 'niebla'].includes(m.tiempo),
  montar({ ancho, tinte, semilla }) {
    const luz = new Map<string, number>()
    // Arde: la noche casi no lo apaga.
    const color = (c: string) => luz.get(c) ?? (luz.set(c, empaquetar(mezclar(tinte(hex(c)), hex(c), 0.85))), luz.get(c)!)
    const rnd = azar(semilla)
    const BRASAS = ['#ffd35c', '#f58e34', '#e0582a', '#fff2b0']
    // Llega, se consume en brasas, y de la ceniza vuelve a salir.
    const medio = Math.round(ancho * 0.56)
    const V = 1.35
    const LLEGA = Math.ceil((medio + 36) / V)
    const [ARDE, CENIZA, RENACE] = [44, 56, 44]
    const T = [LLEGA, LLEGA + ARDE, LLEGA + ARDE + CENIZA, LLEGA + ARDE + CENIZA + RENACE] as const
    const dura = T[3] + Math.ceil((ancho - medio + 50) / V)
    const Y = 28
    const brasas = Array.from({ length: 150 }, () => ({ a: rnd() * Math.PI * 2, r: Math.sqrt(rnd()) * 17, sale: rnd() * ARDE * 0.8, cae: 0.4 + rnd() * 0.5, tono: BRASAS[Math.floor(rnd() * 4)]! }))
    return {
      dura,
      pintar(p, t) {
        const golpe = t * 0.17
        const alza = Math.sin(golpe + 0.45 * Math.sin(golpe)) * 0.85 + 0.1
        const punto = (a: number, b: number, c: number) => p.punto(a, b, c, true)
        const dibuja = (x: number, y: number, queda = 1) => pintar((a, b, c) => {
          // Al arder se deshace a trozos, siempre los mismos.
          const n = Math.abs(Math.sin(Math.round(a - x) * 12.9 + Math.round(b - y) * 78.2) * 43758.5) % 1
          if (n < queda) punto(a, b, color(queda < 1 && n > queda - 0.25 ? '#fff2b0' : c))
        }, x, y, t, alza)
        const cx = medio + 11
        const cy = Y + 8
        if (t < T[0] || t >= T[3]) {
          const v = t < T[0] ? t - T[0] : t - T[3]
          const x = Math.round(medio + v * V)
          const y = Math.round(Y + Math.sin(v * 0.05) * 7)
          dibuja(x, y)
          // Brasas que va soltando.
          for (let k = 4; k < 60; k += 2) {
            const b = brasas[(t - k + 6000) % 150]!
            punto(x + 4 - k * V * 0.75 + Math.cos(b.a) * 4, y + 10 + Math.sin(b.a) * 6 + k * 0.32 * b.cae, color(b.tono))
          }
          return
        }
        if (t < T[1]) dibuja(medio, Y, 1 - (t - T[0]) / ARDE)
        if (t >= T[2]) dibuja(medio, Y, (t - T[2]) / RENACE)
        const vuelve = Math.max(0, t - T[2]) / RENACE
        for (const b of brasas) {
          const k = t - T[0] - b.sale
          if (k < 0 || vuelve >= 1) continue
          // Caen en remolino y luego se juntan otra vez donde estaba.
          const lejos = Math.min(1, k / 80) * (1 - vuelve)
          const giro = b.a + k * 0.035
          const x = cx + Math.cos(giro) * (b.r * (1 - vuelve) + lejos * 14)
          const y = cy + Math.sin(giro) * b.r * 0.7 * (1 - vuelve) + lejos * 26 * b.cae
          if ((Math.floor(k / 6) + Math.floor(b.r)) % 5) punto(x, y, color(b.tono))
        }
        // El rescoldo, que late despacio antes de prender.
        if (t > T[0] + 20) {
          const r = 2.5 + Math.sin(t * 0.14) * 0.8 + vuelve * 5
          if (vuelve < 0.7) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) punto(cx + i, cy + j, color(i * i + j * j < r * r * 0.4 ? '#fff2b0' : '#ffb43c'))
        }
      },
    }
  },
}
export default fenix
