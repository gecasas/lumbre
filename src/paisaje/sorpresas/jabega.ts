import { colorear, conBorde, dibujo } from '../dibujos'
import { paleta } from '../elenco'
import { buenTiempo, deDia, type Sorpresa } from '../sorpresa'

const COLORES = { w: '#fbf3e6', r: '#c4553d', a: '#2f7fa0', c: '#c98d66', p: '#3b2a26', t: '#efe6d2', k: '#1d2b3a', q: '#3f6f9a' }
const REMEROS = ['.p..p..p..p..p..', '.c..c..c..c..c..', '.tc.tc.tc.tc.tc.', '.t..t..t..t..t..']
const casco = (echados: boolean) => dibujo(
  [`.q${'.'.repeat(27)}w`, `.c....${(echados ? REMEROS[0]! : `.${REMEROS[0]!.slice(0, -1)}`)}......ww`, `qq....${(echados ? REMEROS[1]! : `.${REMEROS[1]!.slice(0, -1)}`)}......wk`, `qqw...${REMEROS[2]!}.....www`, `wwwwwwwwwwwwwwwwwwwwwwwwwwwww.`, `.aaaaaaaaaaaaaaaaaaaaaaaaaaa..`, `..rrrrrrrrrrrrrrrrrrrrrrrr....`].join('\n'), COLORES)

/** La barca de remos de aquí, con su ojo pintado en la proa. */
const jabega: Sorpresa = {
  id: 'jabega', nombre: 'Una jábega entrenando', nivel: 'cotidiano', zona: 'mar', retrato: conBorde(casco(false)), arriba: 88,
  puede: (m) => deDia(m) && buenTiempo(m) && m.hora < 21,
  montar(l) {
    const capas = [casco(false), casco(true)].map((d) => colorear(d, l.tinte))
    const color = paleta(l)
    const desde = 128
    const dura = Math.ceil((l.ancho - desde + 10) / 0.62)
    return {
      dura,
      pintar(p, t) {
        // Cada palada la empuja: avanza a tirones, como de verdad.
        const ciclo = (t % 22) / 22
        const x = Math.round(desde + t * 0.62 + Math.sin(ciclo * 2 * Math.PI) * 1.6)
        const y = 103
        const presencia = Math.min(1, t / 40)
        p.poner(capas[ciclo > 0.5 ? 1 : 0]!, x, y, { presencia })
        if (presencia < 0.8) return
        const giro = Math.cos(ciclo * 2 * Math.PI)
        const hondo = Math.sin(ciclo * 2 * Math.PI) > 0
        for (let i = 0; i < 5; i++) {
          const bx = x + 8 + i * 3
          p.linea(bx, y + 4, bx + giro * 4, y + (hondo ? 9 : 6), color('#d9b56a'))
          if (hondo) p.punto(bx + giro * 4 + 1, y + 9, color('#f2fbfa'))
        }
        for (let n = 0; n < 9; n++) if ((n * 3 + Math.floor(t / 3)) % 4) p.punto(x - 2 - n * 2, y + 7 + (n % 2), color('#cfe6ee'))
      },
    }
  },
}
export default jabega
