/** El Boquerón a la escala de la gente del paseo: seis píxeles y la aleta. Manda la silueta. */
import type { Punto } from '../plumas'
import type { Cuadro, Piernas } from './trayecto'

const [ALETA, AZUL, PLATA, BRILLO, OJO, CAPA, PUNTA, CANA, SEDAL] = ['#173f7a', '#2f86e0', '#c9d8e2', '#f6fbff', '#10182c', '#2260b8', '#8fcdf8', '#e8c06a', '#ffffff']

/** Cada pierna, en píxeles desde la cadera: hacia delante y hacia abajo. La última de cada una es la bota. */
const PIERNAS: Record<Piernas, readonly (readonly [number, number])[][]> = {
  pie: [[[-1, 0], [-1, 1]], [[1, 0], [1, 1]]],
  zancada: [[[-1, 0], [-2, 1]], [[1, 0], [2, 1]]],
  cruce: [[[0, 0], [-1, 1]], [[1, 0], [0, 1]]],
  encogidas: [[[0, 0], [-1, 0]], [[1, 0], [2, 0], [1, 1]]],
  delante: [[[0, 0], [1, 1]], [[1, 0], [2, 0], [3, 0]]],
  atras: [[[-1, 0], [-1, 1], [-2, 2]], [[0, 0], [0, 1], [-1, 2]]],
  cuclillas: [[[-1, 0]], [[1, 0], [2, 0]]],
  sentado: [[[0, 0], [1, 0], [1, 1]], [[1, 0], [2, 0], [2, 1]]],
}
/** Cuánto baja el cuerpo en cada postura. */
const BAJA: Partial<Record<Piernas, number>> = { cuclillas: 1, sentado: 1 }

export function pintarFigura(p: Punto, c: Cuadro): void {
  const { mira } = c
  const [x, y] = [Math.round(c.x), Math.round(c.y) + (BAJA[c.piernas] ?? 0)]
  const lado = (fila: number) => x + Math.round(fila * c.inclina * 0.8)

  // La capa: una tira estrecha que nace en el hombro y se abre en las dos puntas de una cola de pez.
  const [hx, hy] = [x - mira, y]
  const [dx, dy] = [c.capa[0] - c.x + mira, c.capa[1] - c.y]
  const d = Math.hypot(dx, dy) || 1
  const [ux, uy] = [dx / d, dy / d]
  const tallo = Math.max(2, Math.round(d) - 2)
  for (let k = 0; k <= tallo; k++) p(hx + ux * k, hy + uy * k, CAPA)
  for (const a of [-1, 1])
    for (const [k, j] of [[1, 0.8], [2, 1.7]] as const) p(hx + ux * (tallo + k) - uy * j * a, hy + uy * (tallo + k) + ux * j * a, k === 2 ? PUNTA : CAPA)

  // Piernas y botas.
  for (const pierna of PIERNAS[c.piernas])
    pierna.forEach(([a, b], i) => p(lado(2 + b) + a * mira, y + 2 + b, i === pierna.length - 1 ? PLATA : AZUL))
  // Tronco plateado con el costado azul y un brillo de escamas.
  for (let f = 0; f < 2; f++) for (const a of [-1, 0, 1]) p(lado(f) + a * mira, y + f, a === -1 ? AZUL : f === 1 ? BRILLO : PLATA)
  // Cabeza redonda: máscara azul, morro plateado y la aleta en lo alto.
  for (const a of [-1, 0, 1]) p(lado(-2) + a * mira, y - 2, AZUL)
  p(lado(-1) - mira, y - 1, AZUL)
  p(lado(-1), y - 1, OJO)
  p(lado(-1) + mira, y - 1, BRILLO)
  p(lado(-3) - mira, y - 3, ALETA)

  // El sedal sale siempre de la punta de la caña.
  const [px, py] = [Math.round(c.cana[0]), Math.round(c.cana[1]) + (BAJA[c.piernas] ?? 0)]
  if (c.sedal) {
    const { x: ax, y: ay, flojo } = c.sedal
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(ax - px), Math.abs(ay - py))))
    for (let i = 0; i <= n; i++) p(px + ((ax - px) * i) / n, py + ((ay - py) * i) / n + Math.sin((i / n) * Math.PI) * flojo, SEDAL)
  }
  const [mx, my] = [x + mira * (c.cana[0] >= c.x === (mira === 1) ? 2 : 0), y]
  const n = Math.max(1, Math.max(Math.abs(px - mx), Math.abs(py - my)))
  for (let i = 0; i <= n; i++) p(mx + ((px - mx) * i) / n, my + ((py - my) * i) / n, CANA)
  p(mx, my, BRILLO)
}
