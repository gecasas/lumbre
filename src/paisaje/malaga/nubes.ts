import { azar, crearCapa, umbral, type Capa } from '../rejilla'
import type { Tiempo } from '../escena'
import { CLIMA, type Colores } from './paleta'

export interface Nube {
  x: number
  y: number
  dibujo: Capa
  /** Píxeles por fotograma. */
  velocidad: number
}

interface Bola {
  x: number
  y: number
  rx: number
  ry: number
}

type Forma = 'cumulo' | 'banco' | 'jiron'

/** Cada forma reparte sus bolas de otra manera; ninguna nube sale de la misma plantilla. */
function bolas(forma: Forma, w: number, h: number, rnd: () => number): Bola[] {
  if (forma === 'jiron') {
    // Tiras finas de nube alta, desplazadas entre sí.
    return Array.from({ length: 3 }, (_, i) => ({ x: w * (0.3 + 0.2 * i + rnd() * 0.08), y: h * (0.3 + 0.22 * i), rx: w * (0.18 + rnd() * 0.12), ry: h * 0.17 }))
  }
  if (forma === 'banco') {
    const base = [{ x: w / 2, y: h * 0.78, rx: w * 0.47, ry: h * 0.24 }]
    const copos = Array.from({ length: 5 + Math.floor(rnd() * 4) }, () => {
      const r = h * (0.22 + rnd() * 0.26)
      return { x: w * (0.15 + rnd() * 0.7), y: h * 0.72 - r * 0.4, rx: r * 1.7, ry: r }
    })
    return [...base, ...copos]
  }
  const cima = 0.25 + rnd() * 0.5
  const n = 4 + Math.floor(rnd() * 4)
  return Array.from({ length: n }, (_, k) => {
    const t = (k + 0.5) / n
    const r = h * Math.max(0.16, 0.5 - Math.abs(t - cima) * (0.6 + rnd() * 0.4) - rnd() * 0.12)
    return { x: w * (0.12 + 0.76 * t), y: h - r * (0.8 + rnd() * 0.5), rx: r * 1.25, ry: r }
  })
}

export function crearNubes(ancho: number, c: Colores, tiempo: Tiempo): Nube[] {
  const lluvia = CLIMA[tiempo].tapado
  const rnd = azar(lluvia ? 77 : 52)
  const n = lluvia ? 24 : Math.max(5, Math.round(ancho / (tiempo === 'nuboso' ? 30 : tiempo === 'viento' ? 44 : 66)))
  const formas: Forma[] = lluvia ? ['banco'] : ['cumulo', 'cumulo', 'jiron', 'cumulo', 'banco']
  const vuelta = ancho + 160
  return Array.from({ length: n }, (_, i): Nube => {
    const forma = formas[i % formas.length]!
    const w = Math.round(lluvia ? 80 + rnd() * 60 : forma === 'cumulo' ? 28 + rnd() * 50 : 44 + rnd() * 46)
    const h = Math.round(forma === 'cumulo' ? w * (0.26 + rnd() * 0.14) : lluvia ? w * 0.22 : forma === 'banco' ? 9 + rnd() * 5 : 6 + rnd() * 3)
    const partes = bolas(forma, w, h, rnd)
    const plana = forma === 'jiron' ? h : h - 1 - Math.floor(rnd() * 2)
    const dentro = (x: number, y: number) =>
      y < plana && partes.some((b) => ((x - b.x) / b.rx) ** 2 + ((y - b.y) / b.ry) ** 2 < 1)
    const dibujo = crearCapa(w, h, (x, y) => {
      if (!dentro(x, y)) return null
      if (forma === 'jiron') return umbral(x, y) < 0.72 ? c.nube[dentro(x, y - 1) ? 1 : 0] : c.nube[0]
      if (!dentro(x + 1, y - 2)) return c.nube[0]
      const t = y / h + (umbral(x, y) - 0.5) * 0.3
      return t < 0.5 ? c.nube[0] : t < 0.78 ? c.nube[1] : c.nube[2]
    })
    const alto = lluvia ? -8 + rnd() * 34 : forma === 'jiron' ? 3 + rnd() * 20 : forma === 'banco' ? 34 + rnd() * 16 : 8 + rnd() * 30
    return { dibujo, x: ((i + rnd() * 0.8) / n) * vuelta, y: Math.round(alto), velocidad: (CLIMA[tiempo].ventoso ? 0.22 : lluvia ? 0.09 : 0.02) + rnd() * 0.035 }
  })
}
