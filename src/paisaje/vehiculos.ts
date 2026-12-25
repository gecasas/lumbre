/** Coches y helicóptero, a la escala de la gente: tres píxeles y medio por metro. */
import { colorear, dibujo, type Pincel } from './dibujos'
import { CALZADA, paleta } from './elenco'
import { umbral, type Capa } from './rejilla'
import type { Lugar } from './sorpresa'

const COMUN = { n: '#22202a', g: '#a8adb4', v: '#9fc8dc', k: '#33303c', F: '#fff0b8', T: '#ff5a4a' }
const DEPORTIVO = '......aaaaa.......\n....aavvkvvaa.....\n.aaaaawwaaaaaaaa..\nTaaaawwwwaaaaaaaF.\naannnawwaaaannnaa.\n..ngn......ngn....'
const TURISMO = '.....aaaaaaa....\n....avvkvvkva...\n.aaaavvkvvkvaaa.\nTaaaaaaaaaaaaaaF\naaannnaaaaannnaa\n...ngn.....ngn..'
const FURGONETA = '.aaaaaaaaaaaa....\naaaaaaaaaaaavva..\naawwwaaawwwavvva.\nTaaaaaaaaaaaaaaaF\naaannnaaaaannnaaa\n...ngn.....ngn...'
export type Coche = 'deportivo' | 'turismo' | 'furgoneta'
const ARTES: Record<Coche, string> = { deportivo: DEPORTIVO, turismo: TURISMO, furgoneta: FURGONETA }
export const arteCoche = (cual: Coche, a: string, w = '#fbf3e6') => dibujo(ARTES[cual], { ...COMUN, a, w })

/** Uno para cada lado. */
export const coche = (l: Lugar, cual: Coche, a: string, w?: string): readonly [Capa, Capa] => [colorear(arteCoche(cual, a, w), l.tinte), colorear(arteCoche(cual, a, w), l.tinte, true)]
export function rodar(p: Pincel, c: readonly [Capa, Capa], x: number, sentido: 1 | -1, t: number, bota = true): void {
  p.poner(c[sentido > 0 ? 0 : 1], x, CALZADA - 5 - (bota && t % 7 < 2 ? 1 : 0))
}

const HELICOPTERO = `
...............m............
ss.............m............
.ss.........wwwwwww.........
.sssoooooooowwwwwwvvv.......
...soooooooowwwwwwvvvv......
..........oooooooovvvvo.....
...........oooooooooooo.....
............oooooooooo......
.............n......nk......
..........nnnnnnnnnnnnn.....`
export const RETRATO_HELICOPTERO = dibujo(`.....mmmmmmmmmmmmmmmmmmm....${HELICOPTERO}`, { m: '#4a4a58', s: '#33415c', w: '#fbf3e6', o: '#e8923c', v: '#9fd0e8', n: '#33303c', k: '#1d1a24' })

/** El de las noticias. `donde` dice por dónde va; `mira`, a qué punto apunta de noche con su foco. */
export function crearHelicoptero(l: Lugar, donde: (t: number) => { x: number; y: number }, mira?: (t: number) => { x: number; y: number } | null) {
  const cuerpo = dibujo(HELICOPTERO.slice(1), { m: '#4a4a58', s: '#33415c', w: '#fbf3e6', o: '#e8923c', v: '#9fd0e8', n: '#33303c', k: '#1d1a24' })
  const capas = [false, true].map((r) => colorear(cuerpo, l.tinte, r))
  const [color, viva] = [paleta(l), paleta(l, 1)]
  let lado = 0
  return (p: Pincel, t: number) => {
    const [a, b] = [donde(t), donde(t + 3)]
    if (Math.abs(b.x - a.x) > 0.8) lado = b.x < a.x ? 1 : 0
    const [x, y] = [Math.round(a.x), Math.round(a.y)]
    const foco = l.noche && mira?.(t)
    if (foco) {
      const [fx, fy] = [x + (lado ? 6 : 21), y + 9]
      for (let k = 0; k <= 1; k += 0.02) {
        const abre = 1 + k * 7
        for (let j = -abre; j <= abre; j++) {
          const [px, py] = [Math.round(fx + (foco.x - fx) * k + j), Math.round(fy + (foco.y - fy) * k)]
          if (umbral(px, py) < 0.34) p.punto(px, py, viva('#fff2c4'))
        }
      }
    }
    p.poner(capas[lado]!, x, y)
    // Las aspas: una raya que se acorta y se alarga.
    const eje = x + (lado ? 12 : 15)
    const largo = [10, 7, 3, 7][t % 4]!
    for (let k = -largo; k <= largo; k++) p.punto(eje + k, y - 1, color('#4a4a58'))
    const cola = x + (lado ? 27 : 0)
    for (let k = -1; k <= 1; k++) p.punto(cola + (t % 2 ? k : 0), y + 1 + (t % 2 ? 0 : k), color('#4a4a58'))
    // La cámara, con su piloto.
    if (t % 16 < 8) p.punto(x + (lado ? 5 : 22), y + 8, viva('#ff5a4a'))
  }
}
