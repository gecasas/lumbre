import { conBorde, dibujo } from '../dibujos'
import { paleta, persona, pisar, salpica, SUELO, vecino } from '../elenco'
import type { Sorpresa } from '../sorpresa'

const RETRATO = conBorde(dibujo('...aaa...\n..aaaaa..\n...ccc...\n..aaaaa..\n.caaaaac.\n..aaaaa..\n...r.r...\n...r.r...\n.eeeeeee.', { a: '#f0c04e', c: '#e8b48c', r: '#d8483f', e: '#8fc4d8' }))

const charcos: Sorpresa = {
  id: 'charcos', nombre: 'Saltar en los charcos', nivel: 'cotidiano', zona: 'paseo', arriba: 80, retrato: RETRATO,
  puede: (m) => m.tiempo === 'lluvia' && !m.noche && m.hora >= 8,
  montar(l) {
    // Chubasquero amarillo y botas rojas.
    const nino = persona(l, { p: '#f0c04e', c: '#e8b48c', t: '#f0c04e', b: '#d8483f' })
    const padre = persona(l, vecino(l, 3))
    const color = paleta(l)
    const agua = color('#e4f4f8')
    const x0 = 512 - l.origen
    const CHARCOS = [0, 17, 35, 54]
    const CADA = 62
    const dura = CHARCOS.length * CADA + 40
    return {
      dura,
      pintar(p, t) {
        const visto = Math.min(1, t / 10, (dura - t) / 12)
        for (const c of CHARCOS) for (let i = -4; i <= 4; i++) p.punto(x0 + c + i, SUELO, color(i % 3 ? '#8fc4d8' : '#b9dce6'))
        const cual = Math.min(CHARCOS.length - 1, Math.floor(t / CADA))
        const k = t - cual * CADA
        const salto = k < 40 ? Math.floor(k / 13.4) : -1
        const enSalto = k < 40 ? (k % 13.4) / 13.4 : 0
        const de = CHARCOS[cual]!
        const va = k >= 40 && cual < 3 ? ((k - 40) / 22) * (CHARCOS[cual + 1]! - de) : 0
        pisar(p, nino(k < 40 ? 'ninoBrazos' : Math.floor(t / 3) % 2 ? 'nino' : 'nino2'), x0 + de - 1 + va, visto, Math.sin(enSalto * Math.PI) * 6)
        // Salpica al caer: el segundo salto es mejor que el primero, y el tercero, el mejor.
        if (k > 13 && k < 54) for (let n = 1; n <= 3; n++) if (salto === n || salto === -1 && n === 3) salpica(p, x0 + de, SUELO, k - Math.ceil(n * 13.4), agua, 0.7 + n * 0.3)
        pisar(p, padre('quieto'), x0 - 12, visto)
      },
    }
  },
}
export default charcos
