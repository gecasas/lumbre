/**
 * La Biznaga: heroína propia. Pelo de jazmines, traje verde de penca y una capa de pétalos que se
 * va deshaciendo al volar. Aquí, a la escala de la gente del paseo.
 */
import { colorear, dibujo, type Pincel } from './dibujos'
import { paleta } from './elenco'
import { suerte } from './rejilla'
import type { Lugar } from './sorpresa'

const COLORES = { w: '#ffffff', y: '#ffd84a', c: '#e2ac82', v: '#2f9a5a', o: '#1f6f42', b: '#f4f7e4', l: '#d4f0c0', k: '#1d2b22' }
const POSTURAS = {
  vuela: '.........ww..\n..ll....wyww.\nbbvvvvvvwwyw.\nb.ovvvvv.kc..\n..bbovvv.cccc\n....b........',
  sube: '..cc.\n..c..\n.wwww\nwywwy\nwwkck\n..vv.\n.lvv.\nllvv.\nl.vo.\n..vo.\n..b..\n..b..',
  pie: '.www.\nwywyw\nwkckw\n.vvv.\ncvvvc\nlvvvl\nlo.vl\n.b.b.',
  saluda: '.www.\nwywywc\nwkckwc\n.vvvc.\ncvvv..\nlvvvl.\nlo.vl.\n.b.b..',
} as const
export type Postura = keyof typeof POSTURAS

export function crearBiznaga(l: Lugar) {
  // Como El Boquerón, de noche se oscurece menos que la ciudad.
  const tono = paleta(l, l.noche ? 0.8 : 0.35)
  const capas = Object.fromEntries(Object.entries(POSTURAS).map(([k, arte]) => {
    const d = dibujo(arte, COLORES)
    return [k, [false, true].map((r) => colorear(d, (c) => (l.noche ? c : l.tinte(c)), r))]
  })) as unknown as Record<Postura, [ReturnType<typeof colorear>, ReturnType<typeof colorear>]>
  return {
    /** `x`, `y`, el centro. */
    pintar(p: Pincel, x: number, y: number, postura: Postura, mira: 1 | -1, presencia = 1) {
      const capa = capas[postura][mira > 0 ? 0 : 1]
      p.poner(capa, x - capa.ancho / 2, y - capa.alto / 2, { presencia })
    },
    /** Los pétalos que deja por donde ha pasado. */
    estela(p: Pincel, t: number, donde: (t: number) => { x: number; y: number }, largo = 34) {
      for (let k = 3; k < largo; k += 2) {
        if (t - k < 0) break
        const a = donde(t - k)
        const n = t - k
        if (suerte(n, 3) < k / largo) continue
        p.punto(a.x + (suerte(n, 1) - 0.5) * 6, a.y + (suerte(n, 2) - 0.5) * 5 + k * 0.22, tono(n % 3 ? '#ffffff' : '#d4f0c0'))
      }
    },
  }
}
/** Por dónde pasa: puntos con su fotograma, unidos por curvas suaves. */
export function ruta(puntos: readonly (readonly [t: number, x: number, y: number])[]): (t: number) => { x: number; y: number } {
  return (t) => {
    let i = 0
    while (i < puntos.length - 2 && t > puntos[i + 1]![0]) i++
    const [p0, p1, p2, p3] = [puntos[Math.max(0, i - 1)]!, puntos[i]!, puntos[i + 1]!, puntos[Math.min(puntos.length - 1, i + 2)]!]
    const u = Math.max(0, Math.min(1, (t - p1[0]) / (p2[0] - p1[0])))
    const cruza = (k: 1 | 2) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u ** 3)
    return { x: cruza(1), y: cruza(2) }
  }
}
