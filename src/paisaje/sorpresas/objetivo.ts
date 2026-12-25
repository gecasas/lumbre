import { crearCohetes } from '../cohetes'
import { colorear, conBorde, dibujo } from '../dibujos'
import { persona, pisar, suave, tramo, vecino } from '../elenco'
import { azar, empaquetar, hex } from '../rejilla'
import type { Sorpresa } from '../sorpresa'

const ESTRELLA = conBorde(dibujo('........o........\n.......ooo.......\n.......owo.......\n......oowoo......\n......owwoo......\nooooooowwooooooo.\n.oowwwwwwwooooo..\n..oowwwwwoooo....\n....owwoooooo....\n...oowwoooooo....\n...owoooooodd....\n..ooooo.ooddd....\n..ooo.....ddd....\n.oo.........dd...', { o: '#f4c23c', w: '#fff2b0', d: '#d99a24' }), '#7a4a14')
const PAPELES = ['#ff6a5a', '#ffd84a', '#4fd09a', '#5aa8f0', '#f58ac0']

/** Al cumplir un objetivo entero: una fiesta para toda la bahía. */
const objetivo: Sorpresa = {
  id: 'objetivo', nombre: 'La fiesta del objetivo cumplido', nivel: 'logro', aPeticion: true, retrato: ESTRELLA, arriba: 0,
  montar(l) {
    const cohetes = crearCohetes(l.ancho, 24, 7, !l.noche)
    const estrella = colorear(ESTRELLA)
    const brillo = empaquetar(hex('#fff6d0'))
    const rnd = azar(31)
    const papeles = Array.from({ length: Math.round(l.ancho / 4) }, () => ({ x: rnd() * l.ancho, sale: rnd() * 200, cae: 0.5 + rnd() * 0.5, gira: rnd() * 6, color: empaquetar(hex(PAPELES[Math.floor(rnd() * 5)]!)) }))
    const gente = Array.from({ length: 14 }, (_, i) => ({ quien: persona(l, vecino(l, 120 + i)), x: 420 + i * 21 + Math.round(rnd() * 8) - l.origen, fase: rnd() * 6 }))
    const [cx, cy] = [484 - l.origen, 30]
    const { dura } = cohetes
    return {
      dura,
      pintar(p, t) {
        cohetes.pintar(p, t)
        const visto = Math.min(1, t / 14, (dura - t) / 20)
        for (const g of gente) pisar(p, g.quien('brazos'), g.x, visto, Math.abs(Math.sin(t * 0.28 + g.fase)) * 3)
        for (const c of papeles) {
          const v = t - c.sale
          if (v < 0 || v * c.cae > 98) continue
          const x = c.x + Math.sin(v * 0.1 + c.gira) * 4
          p.punto(x, v * c.cae, c.color)
          if (Math.sin(v * 0.35 + c.gira) > 0) p.punto(x + 1, v * c.cae, c.color)
        }
        // La estrella sube desde la ciudad y se queda arriba, con rayos que giran despacio.
        const sube = suave(tramo(t, 20, 70)) - suave(tramo(t, dura - 40, dura))
        if (sube <= 0) return
        const y = 82 - sube * (82 - cy) + Math.sin(t * 0.09)
        if (sube > 0.95) for (let r = 0; r < 8; r++) for (let k = 13; k < 21; k++) {
          const a = (r / 8) * 2 * Math.PI + t * 0.012
          if (k % 2) p.punto(cx + Math.cos(a) * k, y + Math.sin(a) * k, brillo)
        }
        p.poner(estrella, cx - 9, y - 8, { detras: sube < 0.6 })
      },
    }
  },
}
export default objetivo
