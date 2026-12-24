import { colorear, dibujo } from '../dibujos'
import { empaquetar, hex } from '../rejilla'
import type { Sorpresa } from '../sorpresa'

const animal = dibujo(
  `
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
................sss.....................`,
  { s: '#4f6f9c', h: '#6f91ba', w: '#e6ecee', l: '#b9c6d2', k: '#1b2338', m: '#33496e' },
)

const ballena: Sorpresa = {
  id: 'ballena', nombre: 'La ballena voladora', frecuencia: 'mensual', retrato: animal, arriba: 0,
  puede: (m) => m.tiempo !== 'tormenta' && m.tiempo !== 'niebla',
  montar({ ancho, tinte }) {
    const capa = colorear(animal, tinte)
    const agua = empaquetar(tinte(hex('#eafaff')))
    const VELOCIDAD = 0.85
    const dura = Math.ceil((ancho + 56) / VELOCIDAD)
    return {
      dura,
      pintar(p, t) {
        const x = t * VELOCIDAD - 44
        const y = 22 + Math.sin(t * 0.03) * 7
        // Nada: la ola la recorre y crece hacia la cola.
        for (let a = 0; a < capa.ancho; a++) {
          const ola = Math.sin(t * 0.11 + a * 0.14) * (0.5 + 3 * (1 - a / capa.ancho) ** 2)
          for (let b = 0; b < capa.alto; b++) {
            const color = capa.datos[b * capa.ancho + a]!
            if (color) p.punto(Math.round(x) + a, Math.round(y + ola) + b, color, true)
          }
        }
        const sopla = t % 130
        if (sopla < 34) for (let n = 0; n < 9; n++) {
          const k = sopla - n * 1.5
          if (k > 0 && k < 18) p.punto(x + 29 + (n % 3 - 1) * k * 0.35, y - 1 - Math.sin((k / 18) * Math.PI) * 9 + k * 0.2, agua, true)
        }
      },
    }
  },
}
export default ballena
