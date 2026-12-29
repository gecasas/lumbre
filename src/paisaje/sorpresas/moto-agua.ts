import { colorear, dibujo } from '../dibujos'
import { marLibre, paleta } from '../elenco'
import { MOTO_AGUA } from '../retratos'
import { buenTiempo, deDia, type Sorpresa } from '../sorpresa'

const MOTO = dibujo('....pp.....\n....cc.....\n...rrrcn...\n...rrr.nn..\n...bbbwww..\n.wwbbwwwwww\naaaaaaaaaaa\n.aaaaaaaaa.', { p: '#3b2a26', c: '#c98d66', r: '#f0a03c', b: '#33415c', n: '#33303c', w: '#fbf3e6', a: '#d8483f' })

const motoAgua: Sorpresa = {
  id: 'moto-agua', nombre: 'Una moto de agua', nivel: 'cotidiano', zona: 'mar', retrato: MOTO_AGUA, arriba: 90,
  puede: (m) => deDia(m) && buenTiempo(m) && (m.estacion === 'verano' || m.estacion === 'primavera'),
  montar(l) {
    const capas = [false, true].map((r) => colorear(MOTO, l.tinte, r))
    const color = paleta(l)
    const [desde, hasta] = [140, l.ancho + 20]
    const ida = Math.ceil((hasta - desde) / 3)
    // Entra por la derecha, gira lejos del letrero y vuelve a salir.
    const donde = (t: number) => (t < ida ? { x: hasta - t * 3, y: 110, s: -1 } : { x: desde + (t - ida) * 3, y: 104, s: 1 })
    const { hasta: orilla } = marLibre(l)
    return {
      dura: ida * 2,
      pintar(p, t) {
        // La estela: dos líneas de espuma que se abren y se deshacen.
        for (let k = 1; k < 34; k++) {
          const a = donde(Math.max(0, t - k))
          if (a.x < 165 || t < k) continue
          for (const lado of [-1, 1]) if ((k * 3 + t) % 5 > k / 9) for (let n = 0; n < 2; n++) p.punto(a.x - a.s * 2 + n + 4, a.y + 2 + lado * k * 0.09, color(k < 12 ? '#ffffff' : '#bfe0e8'))
        }
        const { x, y, s } = donde(t)
        // De vez en cuando pilla una ola y vuela.
        const salta = Math.max(0, Math.sin(t * 0.21)) ** 6 * 3
        const presencia = Math.min(1, (x - 145) / 22)
        p.poner(capas[s < 0 ? 1 : 0]!, x, y - 6 - salta, { presencia })
        if (salta < 1 && x < orilla + 60) for (let n = 0; n < 5; n++) p.punto(x + (s < 0 ? 11 + n : -1 - n), y - (n * 7 + t * 3) % 5, color('#ffffff'))
      },
    }
  },
}
export default motoAgua
