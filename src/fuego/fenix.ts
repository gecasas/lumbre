import { ala, pluma, type Punto, type Tonos } from '../paisaje/plumas'

type Cuatro = readonly [string, string, string, string]
const disco = (p: Punto, x: number, y: number, rx: number, ry: number, color: string) => {
  for (let j = -ry; j <= ry; j += 0.5) for (let i = -rx; i <= rx; i += 0.5) if ((i / rx) ** 2 + (j / ry) ** 2 <= 1) p(x + i, y + j, color)
}
const PICO = '#ffcf5a'
const OJO = '#10222e'

/** De frente, con las alas a los lados. `abre` va de 0 (plegadas) a 1. */
export function fenixDeFrente(p: Punto, x: number, y: number, abre: number, vaiven: number, [c1, c2, c3, c4]: Cuatro): void {
  const largas: Tonos = [c1, c2, c3]
  const cortas: Tonos = [c1, c3, c4]
  // La cola, con un ojo de luz en cada punta.
  for (const i of [-2, 2, -1, 1, 0]) {
    const [mide, giro] = [12 + (2 - Math.abs(i)) * 3, Math.PI / 2 - i * (0.1 + 0.2 * abre)]
    pluma(p, x + i * 0.6, y + 4, giro, mide, 1.1, largas, Math.sin(vaiven + i) * 0.3)
    const punta = giro + Math.sin(vaiven + i) * 0.17
    disco(p, x + i * 0.6 + Math.cos(punta) * mide * 0.94, y + 4 + Math.sin(punta) * mide * 0.94, 1, 1, c4)
  }
  const alza = -1.05 + 1.72 * abre + Math.sin(vaiven * 1.6) * 0.14 * abre
  for (const mira of [1, -1] as const) ala(p, x - mira * 2, y - 2, { largo: 13 + 13 * abre, alza, mira, plumas: 7, grueso: 1.5, tonos: largas, cobertoras: cortas })
  disco(p, x, y + 0.5, 3.6, 6, c1)
  disco(p, x, y, 2.7, 5, c2)
  disco(p, x, y + 0.5, 1.6, 3.4, c3)
  for (const j of [-1.5, 0.5, 2.5]) p(x, y + j, c4)
  // Cuello, cresta y cabeza de lado.
  for (const giro of [-2.3, -1.85, -1.4]) pluma(p, x, y - 9, giro, 6, 0.7, [c1, c3, c4], 0.3)
  disco(p, x, y - 6, 1.9, 3, c2)
  disco(p, x, y - 9, 3, 2.8, c1)
  disco(p, x, y - 9, 2.2, 2, c3)
  for (const [i, j] of [[3, -9], [4, -8.6], [3, -8]] as const) p(x + i, y + j, PICO)
  p(x + 1, y - 9.4, OJO)
}

/** Volando de lado. `camino(k)` dice dónde estaba hace `k` pasos: por ahí va la cola. */
export function fenixVolando(p: Punto, camino: (k: number) => readonly [number, number], alza: number, vaiven: number, [c1, c2, c3, c4]: Cuatro): void {
  const [x, y] = camino(0)
  const [ax, ay] = camino(1.2)
  const mira = x >= ax ? 1 : -1
  const [dx, dy] = [x - ax, y - ay]
  const mide = Math.hypot(dx, dy) || 1
  const [ux, uy] = [dx / mide || mira, dy / mide]
  // Tres cintas de plumas que siguen el vuelo y acaban en un ojo de pavo real.
  for (const pasada of [1, 0])
    for (const cinta of [-1, 1, 0]) {
      const fin = cinta ? 8 : 10
      for (let k = 0.6; k <= fin; k += 0.12) {
        const [px, py] = camino(k)
        const u = k / fin
        const abre = cinta * (0.6 + u * 7) + Math.sin(vaiven * 0.8 - k * 0.8 + cinta) * 1.4 * u
        const r = (u > 0.88 ? 1.7 : 0.95 - 0.5 * u) + pasada * 0.8
        disco(p, px - uy * abre, py + ux * abre, r, r, pasada ? c1 : u > 0.93 ? c4 : u > 0.86 ? c3 : cinta ? c2 : c3)
      }
    }
  const tonos: Tonos = [c1, c2, c3]
  ala(p, x + ux, y - 1 + uy, { largo: 24, alza: alza * 0.85 + 0.25, mira, plumas: 6, grueso: 1.3, tonos: [c1, c1, c2], cobertoras: [c1, c2, c2] })
  for (const [r, color] of [[1, c1], [0, c2]] as const) for (let k = -5; k <= 5; k += 0.5) {
    const g = 2.8 * Math.sqrt(1 - (k / 6.5) ** 2) + r
    disco(p, x + ux * k, y + uy * k, g, g, color)
  }
  disco(p, x + ux * 1.5, y + uy * 1.5 + 1.2, 3, 1.5, c3)
  // Cuello en ese y cabeza por delante.
  const [hx, hy] = [x + ux * 9 , y + uy * 9 - 3.5]
  for (const [r, color] of [[2.5, c1], [1.6, c2]] as const) for (let k = 0; k <= 1; k += 0.1) disco(p, x + ux * 4 + (hx - x - ux * 4) * k, y + uy * 4 + (hy - y - uy * 4) * k, r, r, color)
  for (const giro of [0.25, 0.65, 1.05]) pluma(p, hx, hy - 1, mira === 1 ? Math.PI + giro : -giro, 7, 0.7, [c1, c3, c4], mira * 0.35)
  disco(p, hx, hy, 3.1, 2.8, c1)
  disco(p, hx, hy, 2.3, 2, c3)
  for (const [i, j] of [[3, 0], [4, 0], [5, 0.8], [3, 1]] as const) p(hx + i * mira, hy + j, PICO)
  p(hx + mira, hy - 0.4, OJO)
  ala(p, x - ux, y - 1 - uy, { largo: 29, alza, mira, plumas: 8, grueso: 1.5, tonos, cobertoras: [c1, c3, c4] })
}
