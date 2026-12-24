import { ala, estampar, retratar, type Punto, type Tonos } from '../plumas'
import { empaquetar, hex, mezclar } from '../rejilla'
import type { Sorpresa } from '../sorpresa'

const COLORES = { s: '#4f6f9c', h: '#6f91ba', w: '#e6ecee', l: '#b9c6d2', k: '#1b2338', m: '#33496e' }
const FILAS = `
s.s.............sssssssssss.............
sss..........ssshhhhhhhhhhsssss.........
.sss.......ssshhhhhhhhhhhhhhhssss.......
..sss....sssssssssssssssssssssssssss....
...ssssssssssssssssssssssssssssssssss...
....ssssssssssssssssssssssssssssskksss..
.....sssssssssssssssssssssssssssskksssss
......ssssssssssssssssssssssssssssssssss
.......ssssssssssssssssssssssssmmmmmmmm.
........sswwwwwwwwwsswwwwwwwwwwwwwwwwww.
.........wwlwlwwwwsssswwlwlwlwlwlwlwww..
...........wwwwwwssssswwwwwwwwwwwwww....
.............wwwsssswwwwwwwwwwww........
................sss.....................`.trim().split('\n')
const PLUMAS: Tonos = ['#6f8cb3', '#ffffff', '#dbe6f1']
const CORTAS: Tonos = ['#a9bdd6', '#f3f7fb', '#ffffff']
const LEJANAS: Tonos = ['#6f88ab', '#c4d2e2', '#a9bbd1']

/** `ola` mueve cada columna; `alza`, las dos alas. */
function pintar(p: Punto, x: number, y: number, alza: number, ola: (a: number) => number): void {
  const lomo = ola(23)
  ala(p, x + 27, y + 1 + lomo, { largo: 27, alza: alza * 0.9, mira: 1, plumas: 7, grueso: 1.5, tonos: LEJANAS, cobertoras: LEJANAS })
  estampar((a, b, c) => p(a, b + ola(a - x), c), { filas: FILAS }, COLORES, x, y)
  ala(p, x + 23, y + 3 + lomo, { largo: 32, alza, mira: 1, plumas: 8, grueso: 1.6, tonos: PLUMAS, cobertoras: CORTAS })
}

const ballena: Sorpresa = {
  id: 'ballena', nombre: 'La ballena voladora', frecuencia: 'mensual', arriba: 0,
  retrato: retratar(41, 40, (p) => pintar(p, 0, 25, 0.95, () => 0)),
  puede: (m) => m.tiempo !== 'tormenta' && m.tiempo !== 'niebla',
  montar({ ancho, tinte }) {
    const luz = new Map<string, number>()
    const color = (c: string) => luz.get(c) ?? (luz.set(c, empaquetar(mezclar(tinte(hex(c)), hex(c), 0.2))), luz.get(c)!)
    const agua = color('#eafaff')
    const VELOCIDAD = 0.85
    const dura = Math.ceil((ancho + 56) / VELOCIDAD)
    return {
      dura,
      pintar(p, t) {
        const x = Math.round(t * VELOCIDAD - 44)
        // Bate despacio: baja deprisa y sube con calma. Con cada golpe el cuerpo sube un poco.
        const golpe = t * 0.135
        const alza = Math.sin(golpe + 0.45 * Math.sin(golpe)) * 0.85 + 0.12
        const y = Math.round(32 + Math.sin(t * 0.03) * 5 + Math.sin(golpe + 1.4) * 1.5)
        // Nada: la ola la recorre y crece hacia la cola.
        pintar((a, b, c) => p.punto(a, b, color(c), true), x, y, alza, (a) => Math.round(Math.sin(t * 0.11 + a * 0.14) * (0.5 + 3 * (1 - a / 40) ** 2)))
        const sopla = t % 130
        if (sopla < 34) for (let n = 0; n < 9; n++) {
          const k = sopla - n * 1.5
          if (k > 0 && k < 18) p.punto(x + 31 + (n % 3 - 1) * k * 0.35, y - 1 - Math.sin((k / 18) * Math.PI) * 9 + k * 0.2, agua, true)
        }
      },
    }
  },
}
export default ballena
