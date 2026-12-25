/** El sedal de El Boquerón se clava siempre en algo que existe y se ve, en todos sus eventos y con cualquier ventana. */
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Cuadro } from './boqueron/trayecto'
import { CATALOGO } from './catalogo'
import type { Pincel } from './dibujos'
import type { EnEscena } from './escena'
import type { Lugar, Sorpresa } from './sorpresa'

class Imagen {
  readonly data: Uint8ClampedArray
  constructor(readonly width: number, readonly height: number) { this.data = new Uint8ClampedArray(width * height * 4) }
}
const figuras = vi.hoisted((): unknown[] => [])
vi.mock('./boqueron/figura', () => ({ pintarFigura: (_: unknown, c: unknown) => figuras.push(c) }))
beforeAll(() => void Object.assign(globalThis, { ImageData: Imagen }))
beforeEach(() => void (figuras.length = 0))

const ANCHOS = [300, 320, 360, 427, 480, 560, 640, 760, 853, 960]
const SEMILLAS = [1, 12345, 777, 90210]
/** Sus eventos, con la forma en que sale él y si sus columnas son las de la ventana o las del mundo. */
const EVENTOS = [['pelea', 0, 'ventana'], ['enmascarado', 0, 'mundo'], ['enmascarado', 1, 'mundo'], ['biznaga', 2, 'mundo']] as const

describe('El Boquerón se cuelga siempre de algo', () => {
  it.each(EVENTOS)('%s, forma %i', async (id, forma, medida) => {
    const [{ malaga }, { calcularAmbiente }] = await Promise.all([import('./malaga'), import('./Paisaje')])
    const s = CATALOGO.find((x) => x.id === id)!
    let clavadas = 0
    for (const ancho of ANCHOS) for (const semilla of SEMILLAS.slice(0, id === 'pelea' ? 1 : undefined)) {
      let lugar!: Lugar
      let pintado = new Set<string>()
      const espiado: Sorpresa = {
        ...s,
        montar(l) {
          lugar = l
          const n = s.montar(l)
          return { ...n, pintar(p, t) { pintado = new Set(); n.pintar({ ...p, punto: (x, y) => void pintado.add(`${Math.round(x)},${Math.round(y)}`) } satisfies Pincel, t) } }
        },
      }
      const escena = malaga.montar(ancho)
      escena.preparar(calcularAmbiente(new Date(2026, 6, 10, 0, 780), 'despejado', { latitud: 36.72, longitud: -4.42 }))
      const e: EnEscena = { sorpresa: espiado, forma, semilla, t: 0, dura: Infinity }
      escena.actuar([e])
      const n = espiado.montar(lugar)
      const pincel: Pincel = { punto: () => undefined, poner: () => undefined, linea: () => undefined }
      for (let t = 0; t < n.dura; t++) {
        figuras.length = 0
        n.pintar(pincel, t)
        const c = figuras[0] as Cuadro | undefined
        if (!c?.sedal?.firme) continue
        clavadas++
        const x = medida === 'ventana' ? c.sedal.x : c.sedal.x - lugar.origen
        const donde = `${id}, ancho ${ancho}, fotograma ${t}: ${x.toFixed(1)},${c.sedal.y.toFixed(1)}`
        expect(x, donde).toBeGreaterThanOrEqual(0)
        expect(x, donde).toBeLessThan(ancho)
        const cima = lugar.cima(Math.round(x + lugar.origen))
        const deLaCiudad = cima?.gancho === true && cima.y === c.sedal.y
        // O en su enemigo, que está pintado justo ahí.
        const [a, b] = [Math.round(x), Math.round(c.sedal.y)]
        expect(deLaCiudad || pintado.has(`${a},${b}`), donde).toBe(true)
      }
    }
    expect(clavadas).toBeGreaterThan(50)
  }, 30_000)
})
