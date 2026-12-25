import { conBorde, dibujo } from '../dibujos'
import { paso, persona, pisar, vecino } from '../elenco'
import type { Sorpresa } from '../sorpresa'

const RETRATO = conBorde(dibujo('...pp...\n...cc...\n.c.tt...\n.ctttcc.\n...tt.c.\n...bb...\n..b..b..\n.z....b.\n......z.', { p: '#a34a2e', c: '#e8b48c', t: '#f0c04e', b: '#33415c', z: '#fbf3e6' }))

const corredores: Sorpresa = {
  id: 'corredores', nombre: 'Gente que sale a correr', nivel: 'cotidiano', zona: 'paseo', arriba: 88, retrato: RETRATO,
  puede: (m) => m.hora >= 7 && m.hora < 23 && !['tormenta', 'nieve'].includes(m.tiempo),
  montar(l) {
    const hacia = l.semilla % 2 ? 1 : -1
    const grupo = ['#f0c04e', '#5fd0c0', '#ff8a5a'].map((t, i) => ({ quien: persona(l, { ...vecino(l, i), t }), x: i * 11 }))
    const recorre = Math.min(l.ancho, 736 - l.origen)
    const dura = Math.ceil((recorre + 40) / 0.85)
    return {
      dura,
      pintar(p, t) {
        for (const [i, g] of grupo.entries()) {
          // El último se queda atrás, para a tomar aire y aprieta.
          const flojo = i === 2 ? Math.min(14, Math.max(0, t - 120) * 0.4) - Math.min(8, Math.max(0, t - 190) * 0.3) : 0
          const v = t * 0.85 - g.x - flojo
          if (v < -4 || v > recorre) continue
          const x = hacia > 0 ? v - 4 : recorre - v
          pisar(p, g.quien(paso(t + i * 2, true), hacia < 0), x, Math.min(1, (recorre - v) / 8), Math.floor(t / 2 + i) % 2 ? 0 : 1)
        }
      },
    }
  },
}
export default corredores
