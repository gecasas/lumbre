import { colorear, dibujo } from '../dibujos'
import { empaquetar, hex, mezclar } from '../rejilla'
import type { Sorpresa } from '../sorpresa'

const COLORES = { w: '#7a3f7e', d: '#2f6350', h: '#2f6350', b: '#c9b98a', Y: '#ffd84a' }
const VUELA = [
  `
.......ww.................
......www......ww.........
......wwww....www.........
.....wwwwww..wwww.....h...
.....wwwwwwwwwww....hhhh..
......wwwwwwwww...hhhhYhh.
........ddddddd..dddhhhhhh
d......dddddddddddd...hh..
dd...dddddddddddd.........
.dddddddbbbbbbb...........
...ddd...d...d............`,
  `
......................h...
....................hhhh..
..................hhhhYhh.
........ddddddd..dddhhhhhh
d......dddddddddddd...hh..
dd...ddwwwwwwwddd.........
.dddddddwwwwwbbb..........
...ddd..wwww..............
.........www..............
..........w...............`,
].map((a) => dibujo(a, COLORES))

const dragon: Sorpresa = {
  id: 'dragon', nombre: 'Un dragón a lo lejos', frecuencia: 'mensual', retrato: VUELA[0]!, arriba: 0,
  puede: (m) => m.tiempo !== 'niebla',
  montar({ ancho, tinte }) {
    // La distancia le quita color, como a la sierra.
    const lejos = VUELA.map((d) => colorear(d, (c) => mezclar(tinte(c), tinte([150, 170, 190]), 0.08)))
    const fuego = ['#fff2b0', '#ffb454', '#e8603c'].map((c) => empaquetar(hex(c)))
    const VELOCIDAD = 1.1
    const dura = Math.ceil((ancho + 60) / VELOCIDAD)
    return {
      dura,
      pintar(p, t) {
        const x = t * VELOCIDAD - 28
        const y = 30 + Math.sin(t * 0.035) * 11
        const bate = Math.floor(t / 6) % 2
        // Va por detrás de la sierra, las torres y todo lo demás.
        p.poner(lejos[bate]!, x, y + bate * 3, { detras: true })
        const sopla = (t - 50) % 150
        if (t > 50 && sopla < 26) for (let n = 0; n < 16; n++) {
          const lejania = (n * 7 + sopla * 3) % 22
          if (lejania < sopla * 2) p.punto(x + 26 + lejania, y + 7 + ((n % 5) - 2) * lejania * 0.13 + lejania * 0.12, fuego[Math.min(2, Math.floor(lejania / 8))]!, true)
        }
      },
    }
  },
}
export default dragon
