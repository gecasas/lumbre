import { colorear, conBorde, dibujo } from '../dibujos'
import { paleta } from '../elenco'
import { umbral } from '../rejilla'
import { buenTiempo, type Sorpresa } from '../sorpresa'

const LINEA = dibujo('rr.............\n.rr............\n.wwwwwwwwwwww..\nwwwkwkwkwkwwkw.\n.sssssssssssss.\n.....gg........\n....gg.........', { r: '#c4553d', w: '#f4f1e6', s: '#b9c3cc', k: '#3f5f80', g: '#8d99a6' })
const AVIONETA = dibujo('....aaaaaa..\na....m..m...\naa.rrrrkk..h\n.rrrrrrrrrrh\n...rrrrrr..h\n.....n......', { a: '#f0c04e', r: '#d8483f', k: '#9fd0e8', m: '#6b4630', h: '#e8edf0', n: '#33303c' })
const TELA = ['#d8483f', '#fbf3e6', '#2f8f8a', '#f0c04e']

const avion: Sorpresa = {
  id: 'avion', nombre: 'Un avión', nivel: 'cotidiano', zona: 'cielo', formas: ['de línea', 'avioneta'], retrato: conBorde(LINEA), arriba: 4,
  puede: (m) => buenTiempo(m),
  montar(l) {
    const color = paleta(l, 0.1)
    if (l.forma === 1) {
      const capa = colorear(AVIONETA, l.tinte)
      const [VELOCIDAD, CUERDA, LARGO] = [1.3, 12, 54]
      return {
        dura: Math.ceil((l.ancho + 90) / VELOCIDAD),
        pintar(p, t) {
          const x = Math.round(t * VELOCIDAD - 12)
          const y = 26 + Math.sin(t * 0.05) * 3
          p.poner(capa, x, y, { detras: true })
          p.linea(x, y + 3, x - CUERDA, y + 3, color('#5c5a66'), true)
          // La pancarta: franjas de colores que ondean.
          for (let k = 0; k < LARGO; k++) for (let j = 0; j < 7; j++) p.punto(x - CUERDA - k, y + j + Math.sin(k * 0.22 + t * 0.35) * (0.4 + k * 0.03), color(j === 0 || j === 6 ? '#fbf3e6' : TELA[Math.floor((k + j) / 7) % 4]!), true)
        },
      }
    }
    const alReves = l.semilla % 2 === 0
    const capa = colorear(LINEA, l.tinte, alReves)
    const estela = color('#ffffff')
    const [VELOCIDAD, LARGA] = [1.1, 78]
    const dura = Math.ceil((l.ancho + LARGA + 20) / VELOCIDAD)
    return {
      dura,
      pintar(p, t) {
        const avance = t * VELOCIDAD - 15
        const x = Math.round(alReves ? l.ancho - avance - 15 : avance)
        const y = Math.round(17 - t * 0.012)
        for (let k = 0; k < LARGA; k++) {
          const px = alReves ? x + 15 + k : x - k
          for (const j of [3, 4]) if (umbral(px & 3, (y + j + Math.floor(k / 30)) & 3) < 0.9 - k / LARGA) p.punto(px, y + j + Math.floor(k / 34), estela, true)
        }
        p.poner(capa, x, y, { detras: true })
        // De noche, una luz que late cada segundo y medio.
        if (l.noche && t % 18 < 4) p.punto(x + (alReves ? 14 : 0), y, color('#ff5a4a'), true)
      },
    }
  },
}
export default avion
