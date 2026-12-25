import { retratar, type Punto } from '../plumas'
import { paleta } from '../elenco'
import { deDia, buenTiempo, type Sorpresa } from '../sorpresa'

const GAJOS = ['#d8483f', '#f0c04e', '#fbf3e6', '#f0c04e', '#2f8f8a', '#fbf3e6', '#d8483f']
const SOMBRA = ['#a8302c', '#c4942c', '#d4c8b0', '#c4942c', '#1f6a68', '#d4c8b0', '#a8302c']

function pintar(p: Punto, x: number, y: number, llama: boolean): void {
  // La vela: gajos que se estrechan hacia los lados, como en una bola.
  for (let j = 0; j <= 30; j++) {
    const r = j < 16 ? 13 * Math.sqrt(1 - ((16 - j) / 16) ** 2) : 13 - ((j - 16) / 14) ** 1.5 * 9.5
    for (let i = -Math.round(r); i <= r; i++) {
      const u = Math.asin(Math.max(-1, Math.min(1, i / (r + 0.5)))) / Math.PI + 0.5
      const g = Math.min(6, Math.floor(u * 7))
      p(x + i, y + j, Math.abs(i) >= Math.round(r) || j === 0 ? '#5a2a30' : u > 0.72 ? SOMBRA[g]! : GAJOS[g]!)
    }
  }
  if (llama) for (const [a, b, c] of [[0, 32, '#ffb43c'], [0, 33, '#ffe27a'], [1, 33, '#ffb43c'], [-1, 33, '#ffb43c']] as const) p(x + a, y + b, c)
  for (let j = 31; j < 37; j++) for (const lado of [-3, 3]) p(x + lado, y + j, '#5c4a3a')
  for (let j = 37; j < 42; j++) for (let i = -3; i <= 3; i++) p(x + i, y + j, j === 37 ? '#5a3a28' : (i + j) % 2 ? '#a8703c' : '#c4904e')
  for (const [a, pelo, ropa] of [[-1, '#3b2a26', '#3f6f9a'], [1, '#c9a35a', '#c4553d']] as const) for (const [b, c] of [[34, pelo], [35, '#e8b48c'], [36, ropa]] as const) p(x + a, y + b, c)
}

const globoAerostatico: Sorpresa = {
  id: 'globo-aerostatico', nombre: 'Un globo aerostático', nivel: 'raro', arriba: 0, retrato: retratar(29, 43, (p) => pintar(p, 14, 0, true)),
  puede: (m) => deDia(m) && buenTiempo(m),
  montar(l) {
    const color = paleta(l)
    const viva = paleta(l, 0.9)
    const V = 0.42
    const dura = Math.ceil((l.ancho + 40) / V)
    return {
      dura: Math.min(dura, 12 * 92),
      pintar(p, t) {
        // Si la ventana es muy ancha, va algo más deprisa.
        const x = Math.round(-16 + t * Math.max(V, (l.ancho + 40) / (12 * 92)))
        // Cada vez que da gas sube un poco, y luego baja despacio.
        const ciclo = t % 150
        const llama = ciclo < 34 && ciclo % 12 < 9
        const y = Math.round(16 + Math.cos((ciclo / 150) * 2 * Math.PI) * 5)
        pintar((a, b, c) => p.punto(a, b, llama && (c === '#ffb43c' || c === '#ffe27a') ? viva(c) : color(c), true), x, y, llama)
      },
    }
  },
}
export default globoAerostatico
