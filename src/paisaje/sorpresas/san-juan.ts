import { conBorde, dibujo } from '../dibujos'
import { paleta, persona, vecino } from '../elenco'
import { orillaPlaya } from '../malaga/playa'
import { azar, umbral } from '../rejilla'
import type { Sorpresa } from '../sorpresa'

const RETRATO = conBorde(dibujo('......r.......\n.....rr...r...\n..r..ror.rr...\n..rr.roorror..\n..rorooooor...\n..roooyyoorr..\n.rrooyyyyoor..\n.roooyyyyyoor.\n.rooyyyyyyoor.\n..royyyyyyor..\n...mmyyyymm...\n.mmkkmmmmkkmm.\nmmkkmmkkmmkkmm', { r: '#d8402c', o: '#f58e34', y: '#ffe27a', m: '#7c5b41', k: '#4a3228' }))
const LLAMAS = ['#d8402c', '#f58e34', '#ffc23c', '#fff2b0']

/** La noche del 23 de junio se queman los júas en la playa. */
const sanJuan: Sorpresa = {
  id: 'san-juan', nombre: 'La noche de San Juan', nivel: 'fecha', retrato: RETRATO, arriba: 70,
  puede: (m) => m.mes === 6 && m.dia === 23 && m.noche && m.tiempo !== 'lluvia' && m.tiempo !== 'tormenta',
  montar(l) {
    const viva = paleta(l, 1)
    const calida = paleta({ ...l, tinte: (c) => [Math.min(255, c[0] * 0.95), c[1] * 0.66, c[2] * 0.5] })
    const rnd = azar(l.semilla)
    const hogueras = [646, 688, 744, 782].map((x, i) => ({ x: x - l.origen, alto: [15, 21, 17, 14][i]!, fase: i * 13 }))
    const gente = Array.from({ length: 16 }, (_, i) => {
      const h = hogueras[i % 4]!
      return { quien: persona({ ...l, tinte: (c) => [Math.min(255, c[0] * 0.95), c[1] * 0.66, c[2] * 0.5] }, vecino(l, 160 + i)), x: h.x + (i % 8 < 4 ? -9 - Math.floor(i / 8) * 5 : 8 + Math.floor(i / 8) * 5), baila: rnd() * 6, pie: Math.floor(rnd() * 3) }
    })
    const dura = 12 * 60
    return {
      dura,
      pintar(p, t) {
        const visto = Math.min(1, t / 30, (dura - t) / 40)
        for (const h of hogueras) {
          const base = Math.min(130, Math.round(orillaPlaya(h.x + l.origen)) + 5)
          // El resplandor en la arena y en el agua, a puntos quietos.
          for (let i = -20; i <= 20; i++) for (let j = -2; j < 5; j++) {
            const y = base + j
            if (y >= orillaPlaya(h.x + i + l.origen) && umbral(h.x + i, y) < (1 - Math.abs(i) / 21) * 0.5 * visto) p.punto(h.x + i, y, calida('#e6b878'))
          }
          // El júa: un muñeco de trapo que se va consumiendo.
          const queda = Math.max(0, 1 - t / 330)
          if (queda > 0.2) for (const [a, b, c] of [[0, -13, '#d9b56a'], [0, -12, '#e8c89a'], [-1, -11, '#5f8f6a'], [0, -11, '#5f8f6a'], [1, -11, '#5f8f6a'], [-2, -11, '#e8c89a'], [2, -11, '#e8c89a'], [0, -10, '#5f8f6a'], [-1, -9, '#33415c'], [1, -9, '#33415c']] as const) p.punto(h.x + a, base + b - 3, calida(c))
          const alto = h.alto * visto
          for (let i = -6; i <= 6; i++) {
            // Cada lengua sube y baja a su ritmo, sin saltos.
            const lengua = (1 - (Math.abs(i) / 7) ** 1.6) * alto * (0.72 + 0.28 * Math.sin(t * 0.23 + i * 1.7 + h.fase)) * (0.85 + 0.15 * Math.sin(t * 0.11 + i * 0.6))
            for (let j = 0; j < lengua; j++) {
              const u = j / lengua + Math.abs(i) / 13
              p.punto(h.x + i + Math.sin(j * 0.4 + t * 0.2) * (j / 14), base - j, viva(LLAMAS[u < 0.3 ? 3 : u < 0.58 ? 2 : u < 0.86 ? 1 : 0]!))
            }
          }
          for (let i = -7; i <= 7; i++) p.punto(h.x + i, base + 1 - (Math.abs(i) % 3 ? 0 : 1), calida(i % 2 ? '#7c5b41' : '#4a3228'))
          for (let n = 0; n < 7; n++) {
            const k = (t + n * 11 + h.fase) % 70
            if (visto > 0.6) p.punto(h.x + Math.sin(k * 0.15 + n * 2) * 5 + (n - 3), base - alto - k * 0.55, viva(k < 34 ? '#ffc23c' : '#d8402c'))
          }
        }
        for (const [i, g] of gente.entries()) {
          const base = Math.min(131, Math.round(orillaPlaya(g.x + l.origen)) + 6 + g.pie)
          const capa = g.quien((Math.floor(t / 9 + g.baila) + i) % 3 ? 'brazos' : 'quieto', i % 2 === 0)
          p.poner(capa, g.x, base - capa.alto - Math.abs(Math.sin(t * 0.16 + g.baila)) * 1.6, { presencia: visto })
        }
      },
    }
  },
}
export default sanJuan
