import { colorear, conBorde, dibujo } from '../dibujos'
import { paleta, persona, vecino } from '../elenco'
import { orillaPlaya } from '../malaga/playa'
import { buenTiempo, deDia, type Sorpresa } from '../sorpresa'

const CASTILLO = dibujo('......r....\n......rr...\n......m....\n.a.a.aaa.a.\n.aaa.aaaaaa\n.asa.asaasa\naaaaaaaaaaa\naasaakkaasa\naaaaakkaaaa', { a: '#d9b26a', s: '#b08a4a', k: '#7a5a34', r: '#d8483f', m: '#5a3a28' })

const castillo: Sorpresa = {
  id: 'castillo-arena', nombre: 'Un castillo de arena', nivel: 'cotidiano', zona: 'playa', deTemporada: true, retrato: conBorde(CASTILLO, '#5a4326'), arriba: 84,
  puede: (m) => m.estacion === 'verano' && deDia(m) && m.hora < 21 && buenTiempo(m),
  montar(l) {
    const capa = colorear(CASTILLO, l.tinte)
    const [a, b] = [persona(l, { ...vecino(l, 41), t: '#e8b48c', b: '#d8483f' }), persona(l, { ...vecino(l, 42), t: '#3f8fb0', b: '#3f8fb0' })]
    const color = paleta(l)
    const x = 716 - l.origen > l.ancho - 14 ? 684 - l.origen : 724 - l.origen
    const suelo = Math.round(orillaPlaya(x + l.origen)) + 3
    const [HACE, MIRA, OLA] = [180, 70, 50]
    const dura = HACE + MIRA + OLA + 60
    return {
      dura,
      pintar(p, t) {
        const visto = Math.min(1, t / 10, (dura - t) / 14)
        // Crece fila a fila; al final llega una ola más larga y se lo lleva.
        const cae = Math.max(0, t - HACE - MIRA)
        const filas = t < HACE ? Math.floor((t / HACE) * capa.alto) : Math.max(0, capa.alto - Math.floor(Math.max(0, cae - 14) / 3))
        for (let j = capa.alto - filas; j < capa.alto; j++) for (let i = 0; i < capa.ancho; i++) {
          const c = capa.datos[j * capa.ancho + i]!
          const hunde = cae > 14 ? Math.min(3, Math.floor((cae - 14) / 8)) : 0
          if (c && suelo - capa.alto + j + 1 + hunde <= suelo) p.punto(x + i, suelo - capa.alto + j + 1 + hunde, c)
        }
        if (cae > 0 && cae < OLA) {
          const sube = Math.sin((cae / OLA) * Math.PI) * 5
          for (let i = -8; i < 20; i++) for (let j = 0; j < 2; j++) if ((i + j + cae) % 5) p.punto(x + i, orillaPlaya(x + i + l.origen) + sube - j, color(j ? '#8fd0e0' : '#ffffff'))
        }
        const triste = cae > 24
        const pone = (quien: typeof a, dx: number, alReves: boolean, k: number) => {
          const pose = t < HACE ? (Math.floor(t / 9 + k) % 2 ? 'agachado' : 'nino') : cae && !triste ? 'ninoBrazos' : t < HACE + MIRA ? 'ninoBrazos' : 'nino'
          const c = quien(pose, alReves)
          p.poner(c, x + dx, suelo + 1 - c.alto - (t >= HACE && !cae ? Math.abs(Math.sin(t * 0.3 + k)) * 2 : 0), { presencia: visto })
        }
        pone(a, -5, false, 0)
        pone(b, 13, true, 1)
      },
    }
  },
}
export default castillo
