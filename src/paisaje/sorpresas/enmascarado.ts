import { colorear, conBorde, dibujo } from '../dibujos'
import { empaquetar, hex } from '../rejilla'
import { buenTiempo, type Sorpresa } from '../sorpresa'

/** Impermeable amarillo, careta blanca y bufanda: un personaje propio, sin parecido con ninguno conocido. */
const figura = conBorde(dibujo(
  `
.......g..
r..aaaag..
rraaawwa..
.rrawkwk..
..raawwa..
..aaaaaa..
.aaaaaa...
.aa..aa...
.b...b....
b...b.....`,
  { g: '#f7f3e6', a: '#f2b544', w: '#faf6ea', k: '#22273f', r: '#c9507a', b: '#3e4a59' },
))
/** De torre en torre: catedral, Alcazaba, castillo y Farola. */
const TORRES = [[384, 24], [430, 62], [504, 55], [550, 45], [600, 46], [644, 58], [690, 40]] as const

const enmascarado: Sorpresa = {
  id: 'enmascarado', nombre: 'Enmascarado del impermeable', frecuencia: 'semanal', retrato: figura, arriba: 14, puede: buenTiempo,
  montar({ ancho, origen, tinte }) {
    const capa = colorear(figura, tinte)
    const cuerda = empaquetar(tinte(hex('#f7f3e6')))
    const visibles = TORRES.filter(([x]) => x - origen > -30 && x - origen < ancho + 30)
    const VUELO = 26
    const PAUSA = 5
    const tramos = visibles.length - 1
    const dura = tramos * (VUELO + PAUSA) + 14
    return {
      dura,
      pintar(p, t) {
        const i = Math.min(tramos - 1, Math.floor(t / (VUELO + PAUSA)))
        const k = Math.min(1, (t - i * (VUELO + PAUSA)) / VUELO)
        const [[x0, y0], [x1, y1]] = [visibles[i]!, visibles[i + 1]!]
        // Un péndulo: rápido abajo y lento en las puntas.
        const avance = (1 - Math.cos(k * Math.PI)) / 2
        const x = x0 + (x1 - x0) * avance - origen
        const y = y0 + (y1 - y0) * avance + Math.sin(k * Math.PI) * (x1 - x0) * 0.3 - 10
        const presencia = Math.min(1, (t + 1) / 6, (dura - t) / 10)
        // La cuerda va al siguiente tejado mientras vuela.
        if (k > 0.04 && k < 1) p.linea(x + 8, y, x1 - origen, y1 - 6, cuerda)
        p.poner(capa, x, y, { presencia })
      },
    }
  },
}
export default enmascarado
