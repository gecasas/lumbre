import { colorear, conBorde, dibujo } from '../dibujos'
import { empaquetar, hex } from '../rejilla'
import { presencia, type Sorpresa } from '../sorpresa'

const cuerpo = `
......O.O.O.........
......OOOOO.........
......bccc......kk..
......bbcc.....kkkk.
.....rrbbr.....kk...
....rrrrrrr....kk...
....rrrrrGG...kkk...
...mmrrrrGG..kkk....
..kkmmmmmmkkkkkk....
.kkkkmmmmkkkkkk.....
.k.kkkkkkkkkkk......
k..kkkkkkkkkk.......
...kk.....kk........`
const PATAS = ['...kk.....kk........\n...k.k....k.k.......\n..k...k..k...k......', '...kk.....kk........\n....kk....kk........\n....k.....k.k.......']
const COMUN = { O: '#ffd35c', G: '#ffe9a6', k: '#ecd3a0', m: '#8f3f5a' }
const REYES = [
  { ...COMUN, r: '#7a4fa3', c: '#f0c8a4', b: '#f4f1ea' },
  { ...COMUN, r: '#c4403a', c: '#e2ac82', b: '#8a4f2a', m: '#2f6f5e' },
  { ...COMUN, r: '#2f8f7a', c: '#6b4230', b: '#2b1d1a', m: '#c98a2e' },
]
const camello = (rey: number, paso: number) => conBorde(dibujo(`${cuerpo}\n${PATAS[paso]}`, REYES[rey]!))
const ESTRELLA = dibujo(
  `
...E.......
...E.......
.E.E.E.....
..EEE......
EEEEEEEee..
..EEE..eeee
.E.E.E...ee
...E.......
...E.......`,
  { E: '#fff6d0', e: '#ffdf8a' },
)

const reyes: Sorpresa = {
  id: 'reyes', nombre: 'Los Reyes Magos', frecuencia: 'fecha', retrato: camello(0, 0), arriba: 4,
  puede: (m) => m.mes === 1 && m.dia === 5 && m.hora >= 17,
  montar({ ancho, tinte }) {
    const camellos = REYES.map((_, i) => PATAS.map((__, paso) => colorear(camello(i, paso), tinte)))
    const estrella = colorear(ESTRELLA)
    const caramelos = ['#ff7a8a', '#7fe0b0', '#ffe07a', '#8ec8ff'].map((c) => empaquetar(hex(c)))
    const FILA = 28 * 3
    const dura = Math.ceil((ancho + FILA + 10) / 0.7)
    return {
      dura,
      pintar(p, t) {
        const frente = t * 0.7 - 20
        p.poner(estrella, frente + 14, 12 + Math.sin(t * 0.06) * 2, { presencia: presencia(t, dura) * (0.85 + 0.15 * Math.sin(t * 0.5)) })
        camellos.forEach((pasos, i) => {
          const x = Math.round(frente - i * 28)
          p.poner(pasos[Math.floor(t / 5 + i * 0.6) % 2]!, x, 80 - (Math.floor(t / 5 + i) % 2))
          // Un puñado de caramelos de vez en cuando.
          const k = (t + i * 23) % 70
          if (k < 14) for (let n = 0; n < 4; n++) p.punto(x + 11 + k * (0.5 + n * 0.28), 87 - k * (0.9 - n * 0.12) + k * k * 0.1, caramelos[n]!)
        })
      },
    }
  },
}
export default reyes
