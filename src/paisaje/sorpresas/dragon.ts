import { TIEMPOS, type Tiempo } from '../escena'
import { estampar, pluma, retratar, type Punto, type Tonos } from '../plumas'
import { empaquetar, hex, mezclar } from '../rejilla'
import type { Sorpresa } from '../sorpresa'

const ORO: Tonos = ['#7a4a1e', '#f2c04e', '#fff0b0']
interface Tinte { borde: string; lomo: string; escama: string; panza: string; raya: string; lejos: string; crin: Tonos }
/** Un color por cada tiempo, para que se sepa de dónde viene. */
const TINTES: Record<Tiempo, Tinte> = {
  despejado: { borde: '#5a1f2e', lomo: '#d8503f', escama: '#f0784f', panza: '#ffd98a', raya: '#d9a04e', lejos: '#a83a38', crin: ['#1c5a66', '#37b3a4', '#8fe6cc'] },
  nuboso: { borde: '#5e3a14', lomo: '#e09a2c', escama: '#f4bd4c', panza: '#fff0c0', raya: '#dcb870', lejos: '#b0741e', crin: ['#6a2a1e', '#c4553d', '#f0906a'] },
  cubierto: { borde: '#16141c', lomo: '#3c3a48', escama: '#5a5868', panza: '#d9a84e', raya: '#a87a30', lejos: '#2a2834', crin: ['#6a4a1a', '#d9a84e', '#ffe09a'] },
  viento: { borde: '#174a52', lomo: '#35b0b4', escama: '#6cd4cc', panza: '#f4ecd0', raya: '#cdbf94', lejos: '#23838a', crin: ['#8a5a24', '#e6bf72', '#fff0c4'] },
  niebla: { borde: '#5c6470', lomo: '#a4adb8', escama: '#c2cad2', panza: '#eceff0', raya: '#c4ccd2', lejos: '#848e9a', crin: ['#6c7686', '#98a6b8', '#d4dce6'] },
  lluvia: { borde: '#123c30', lomo: '#2a8a5c', escama: '#4cb47a', panza: '#d2ecc0', raya: '#9cc894', lejos: '#1e6646', crin: ['#1d4a78', '#3f8fc8', '#9cd4f0'] },
  tormenta: { borde: '#101c4a', lomo: '#2a50b8', escama: '#4a7ce0', panza: '#c2dcff', raya: '#8cb0ec', lejos: '#1e3c8c', crin: ['#8a6a14', '#f4d23c', '#fff6b0'] },
  nieve: { borde: '#5a7494', lomo: '#e6eef6', escama: '#ffffff', panza: '#c2dcf0', raya: '#98bcd8', lejos: '#b4c6d8', crin: ['#2a6a94', '#6cb8e0', '#c4ecff'] },
}
const NOMBRE: Record<Tiempo, string> = { despejado: 'con sol', nuboso: 'con nubes', cubierto: 'con el cielo cubierto', viento: 'con viento', niebla: 'con niebla', lluvia: 'con lluvia', tormenta: 'con tormenta', nieve: 'con nieve' }
const colores = (c: Tinte) => ({ c: c.lomo, e: c.escama, d: c.borde, g: ORO[1], h: ORO[0], w: '#fffbe8', k: '#1b1626', b: c.panza, m: c.crin[1], n: c.crin[2] })
/** Mira a la derecha. El cuello entra por la columna 3. */
const CABEZA = `
..hh....hh..............
.hggh..hggh..hh.........
..hggh.hggh.hggh........
...hgghhgghhggh.........
....hgggghgggh..........
.....hhgggggdddd........
....ddcchgghcccedd..ddd.
...dcccccccccccceeddceed
..dcccwwwcccccccceeeccdd
..dcccwkkdccccceeeecccd.
.dccccwwwcccccccccccccd.
.dcccccccccccdddddddddd.
.dbccccccccddwdwd.wdwd..
..dbbccccdd.d.d.........
...dbbbbbbbdddddddd.....
....ddbbbbbbbbbbbbbd....
......ddddddddddddd.....`.trim().split('\n').map((f, i) => (i ? f : '..' + f))

const LARGO = 124
/** Dónde está el cuerpo a `s` píxeles de la nuca. La onda nace en la cabeza y corre hacia la cola. */
const cuerpo = (s: number, t: number) => ({ x: -s * 0.88, y: Math.sin(s * 0.095 - t * 0.17) * (2.5 + 8.5 * Math.min(1, s / 60)) })
const grueso = (s: number) => 4.6 * Math.min(1, 0.72 + s / 40) * (s < 62 ? 1 : Math.max(0.2, 1 - ((s - 62) / (LARGO - 58)) ** 1.35))

function pintar(p: Punto, x: number, y: number, t: number, { borde: BORDE, lomo: LOMO, escama: ESCAMA, panza: PANZA, raya: RAYA, lejos: LEJOS, crin: CRIN }: Tinte): void {
  const COLORES = colores({ borde: BORDE, lomo: LOMO, escama: ESCAMA, panza: PANZA, raya: RAYA, lejos: LEJOS, crin: CRIN })
  const en = (s: number) => {
    const [a, b] = [cuerpo(s, t), cuerpo(s + 1, t)]
    return { x: x + a.x, y: y + a.y, angulo: Math.atan2(a.y - b.y, a.x - b.x) }
  }
  const pata = (s: number, lejos: boolean, fase: number) => {
    const c = en(s)
    const paso = Math.sin(t * 0.17 + fase) * 0.45
    const [rx, ry] = [c.x + (lejos ? 4 : 0), c.y + grueso(s) * 0.5]
    const [kx, ky] = [rx - 2.5 + paso * 2, ry + 5]
    const [fx, fy] = [kx + 4 + paso * 3, ky + 3.5]
    for (const [ancho, color] of [[2.1, BORDE], [1.1, lejos ? LEJOS : LOMO]] as const)
      for (let k = 0; k <= 1; k += 0.08) for (const [ax, ay, bx, by] of [[rx, ry, kx, ky], [kx, ky, fx, fy]] as const)
        for (let j = -ancho; j <= ancho; j += 0.5) for (let i = -ancho; i <= ancho; i += 0.5) if (i * i + j * j <= ancho * ancho) p(ax + (bx - ax) * k + i, ay + (by - ay) * k + j, color)
    for (const g of [-1.6, 0.2, 2]) for (let k = 0; k < 3; k++) p(fx + 1.5 + k, fy + g + k * 0.4, ORO[k ? 1 : 0])
  }
  pata(36, true, 2.4)
  pata(80, true, 0.6)
  // La cola acaba en un penacho.
  const cola = en(LARGO - 4)
  for (const [giro, mide] of [[0.75, 10], [-0.7, 10], [0.35, 14], [-0.3, 13], [0, 17]] as const) pluma(p, cola.x, cola.y, cola.angulo + Math.PI + giro, mide, 1.5, CRIN, -giro * 0.8)
  // Cresta: va detrás del lomo.
  for (let s = 100; s > 6; s -= 6) {
    const c = en(s)
    const r = grueso(s)
    pluma(p, c.x + Math.sin(c.angulo) * r * 0.6, c.y - Math.cos(c.angulo) * r * 0.6, c.angulo - Math.PI * 0.72, r * 0.8 + 3, 1.2, CRIN)
  }
  for (const pasada of [1, 0])
    for (let s = LARGO; s >= 0; s -= 0.5) {
      const c = en(s)
      const r = grueso(s) + pasada
      for (let j = -r; j <= r; j += 0.5) {
        const v = j / r
        const color = pasada ? BORDE : v > 0.42 ? (Math.floor(s) % 4 === 0 ? RAYA : PANZA) : (Math.floor(s / 2) + Math.round(j / 1.6)) % 3 === 0 ? ESCAMA : LOMO
        p(c.x - Math.sin(c.angulo) * j, c.y + Math.cos(c.angulo) * j, color)
      }
    }
  pata(30, false, 0)
  pata(74, false, 3.1)
  // Crin al viento, detrás de la cabeza.
  const [hx, hy] = [x - 3, y - 11]
  for (const [i, [a, b, giro, mide]] of ([[5, 5, 3.75, 13], [3, 8, 3.45, 15], [3, 12, 3.15, 16], [4, 15, 2.8, 13], [8, 16, 2.45, 10]] as const).entries())
    pluma(p, hx + a, hy + b, giro + Math.sin(t * 0.2 + i) * 0.12, mide, 1.7, CRIN, Math.sin(t * 0.17 + i * 0.8) * 0.5)
  estampar(p, { filas: CABEZA }, COLORES, Math.round(hx), Math.round(hy))
  // Bigotes largos, que ondulan hacia atrás.
  for (const [lado, mide] of [[-1, 24], [1, 27]] as const)
    for (let k = 0; k < mide; k += 0.5) {
      const u = k / mide
      p(hx + 21 + Math.sin(u * 3) * 5 - u * 17, hy + 9 + lado * (1 + u * 9) + Math.sin(u * 7 - t * 0.22 + lado) * 2.4 * u, u < 0.7 ? ORO[1] : ORO[2])
    }
}

const dragon: Sorpresa = {
  id: 'dragon', nombre: 'El dragón de las nubes', nivel: 'muy-raro', arriba: 0,
  retrato: retratar(150, 48, (p) => pintar(p, 125, 24, 8, TINTES.despejado)),
  formas: TIEMPOS.map((t) => NOMBRE[t]), formaDe: (m) => TIEMPOS.indexOf(m.tiempo),
  montar({ ancho, tinte, forma }) {
    const suyo = TINTES[TIEMPOS[forma] ?? 'despejado']
    const luz = new Map<string, number>()
    const color = (c: string) => luz.get(c) ?? (luz.set(c, empaquetar(mezclar(tinte(hex(c)), hex(c), 0.25))), luz.get(c)!)
    const VELOCIDAD = 1.15
    const dura = Math.ceil((ancho + LARGO + 60) / VELOCIDAD)
    return {
      dura,
      // Va por detrás de la sierra, las torres y todo lo demás.
      pintar: (p, t) => pintar((a, b, c) => p.punto(a, b, color(c), true), Math.round(t * VELOCIDAD - 30), Math.round(29 + Math.sin(t * 0.03) * 6), t, suyo),
    }
  },
}
export default dragon
