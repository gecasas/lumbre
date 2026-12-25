import { colorear, conBorde, dibujo } from '../dibujos'
import { buenTiempo, deDia, type Sorpresa } from '../sorpresa'

const RETRATO = conBorde(dibujo('aa.......aa\naaaa...aaaa\nabbaa.aabba\nabbbakabbba\n.aaaakaaaa.\n...aakaa...\n..aabkbaa..\n..abakaba..\n...a.k.a...', { a: '#f0a03c', b: '#ffe27a', k: '#33242a' }))
const ALAS = ['a.a\naka\na.a', '.a.\n.k.\n.a.']
const COLORES = ['#f0a03c', '#fbf3e6', '#7fb8f0', '#f08ab0', '#ffe27a']

const mariposas: Sorpresa = {
  id: 'mariposas', nombre: 'Mariposas', nivel: 'cotidiano', zona: 'paseo', deTemporada: true, retrato: RETRATO, arriba: 60,
  puede: (m) => m.estacion === 'primavera' && deDia(m) && buenTiempo(m),
  montar(l) {
    const bichos = COLORES.map((a, i) => ({ capas: ALAS.map((arte) => colorear(dibujo(arte, { a, k: '#33242a' }), l.tinte)), fase: i * 2.1 }))
    const x0 = 488 - l.origen
    const dura = 12 * 36
    return {
      dura,
      pintar(p, t) {
        for (const [i, b] of bichos.entries()) {
          // Revolotean de flor en flor: avanzan a tirones y nunca en línea recta.
          const s = t * 0.045 + b.fase
          const x = x0 + t * 0.2 + Math.sin(s) * 16 + Math.sin(s * 2.7) * 7 + i * 7
          const y = 80 + Math.sin(s * 1.6 + i) * 8 + Math.sin(t * 0.5 + i * 2) * 1.6
          p.poner(b.capas[Math.floor(t / 2 + i) % 2]!, x, y, { presencia: Math.min(1, t / 14, (dura - t) / 14) })
        }
      },
    }
  },
}
export default mariposas
