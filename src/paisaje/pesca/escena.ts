/** El pescador del muelle. Lo que hace es siempre lo mismo hasta que pica; lo que sale del agua, no. */
import { colorear, dibujo, type Pincel } from '../dibujos'
import { paleta, persona, pisar, salpica, SUELO, type Persona } from '../elenco'
import type { Capa } from '../rejilla'
import type { Lugar } from '../sorpresa'

/** Su cubo no se mueve: es donde acaba lo que pesca. */
const CUBO = '.mm.\nm..m\ngggg\nhggh\n.gg.'
export const X_PESCADOR = 642
/** Donde flota el corcho. */
export const AGUA = 108
/** Fotograma en que lanza, en que pica y en que empieza a tirar. */
export const [LANZA, PICA, TIRA] = [22, 124, 142]

export interface Pescador {
  x: number
  quien: Persona
  color: (c: string) => number
  cubo: Capa
  /** Hasta que pica: llega, lanza y espera. */
  espera: (p: Pincel, t: number) => void
  /** La caña y el hilo desde sus manos. `dobla`, cuánto se curva; `hasta`, dónde acaba el hilo. */
  cana: (p: Pincel, x: number, dobla: number, hasta: readonly [number, number] | null, sube?: number) => void
}

export function crearPescador(l: Lugar): Pescador {
  const x = X_PESCADOR - l.origen
  // Chaleco, y sombrero de paja en vez de pelo.
  const quien = persona(l, { p: '#e6cc96', c: '#c98d66', t: '#4f7a5a', b: '#4a4038' })
  const color = paleta(l)
  const cubo = colorear(dibujo(CUBO, { m: '#8d99a6', g: '#5f8fb0', h: '#476f8c' }), l.tinte)
  const cana: Pescador['cana'] = (p, de, dobla, hasta, sube = 0) => {
    const [ax, ay] = [de + 3, SUELO - 3 - sube]
    let punta: [number, number] = [ax, ay]
    for (let k = 0; k <= 11; k++) {
      const u = k / 11
      punta = [ax + u * 10, ay - u * 10 + u * u * dobla]
      p.punto(punta[0], punta[1], color('#7c5b41'))
    }
    if (!hasta) return
    const n = Math.ceil(Math.hypot(hasta[0] - punta[0], hasta[1] - punta[1]))
    for (let k = 1; k <= n; k++) p.punto(punta[0] + ((hasta[0] - punta[0]) * k) / n, punta[1] + ((hasta[1] - punta[1]) * k) / n, color('#e8f0f4'))
  }
  return {
    x, quien, color, cubo, cana,
    espera(p, t) {
      const visto = Math.min(1, t / 10)
      pisar(p, cubo, x - 7, visto)
      pisar(p, quien(t > LANZA - 8 && t < LANZA + 6 ? 'saluda' : 'quieto'), x, visto)
      if (t < LANZA) return cana(p, x, 0, null)
      const v = Math.min(1, (t - LANZA) / 12)
      const pica = t >= PICA
      const flota = pica ? (t % 6 < 3 ? 3 : 1) : Math.sin(t * 0.15) > 0 ? 1 : 0
      const corcho = [x + 13 + v * 8, v < 1 ? SUELO - 12 + v * (AGUA - SUELO + 12) - Math.sin(v * Math.PI) * 6 : AGUA + flota] as const
      cana(p, x, pica ? 3 + (t % 4 < 2 ? 1 : 0) : 0, corcho)
      p.punto(corcho[0], corcho[1], color('#e0483f'))
      if (!pica) p.punto(corcho[0], corcho[1] - 1, color('#fbf3e6'))
      salpica(p, x + 21, AGUA, t - LANZA - 12, color('#f2fbfa'), 0.6)
      // Una exclamación cuando pica.
      if (pica) for (const j of [0, 1, 2, 4]) p.punto(x + 1, SUELO - 13 + j, color('#fff2c0'))
    },
  }
}
