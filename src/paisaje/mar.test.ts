/** Lo que nada o flota va siempre por el agua: nunca por la arena de la playa, con la ventana que sea. */
import { beforeAll, describe, expect, it } from 'vitest'
import { CATALOGO } from './catalogo'
import type { Pincel } from './dibujos'
import type { EnEscena } from './escena'
import { crearBarcos, MUNDO, ORILLA, origenVisible } from './malaga/ciudad'
import { orillaPlaya, PLAYA } from './malaga/playa'
import type { Sorpresa } from './sorpresa'

class Imagen {
  readonly data: Uint8ClampedArray
  constructor(readonly width: number, readonly height: number) { this.data = new Uint8ClampedArray(width * height * 4) }
}
beforeAll(() => void Object.assign(globalThis, { ImageData: Imagen }))

/** De la ventana más pequeña a una pantalla 4K, en píxeles del paisaje. */
export const ANCHOS = [300, 320, 360, 427, 480, 560, 640, 760, 853, 960]
/** Las olas suben y bajan un par de filas. */
const OLA = 2
const enArena = (mundo: number, y: number) => mundo >= PLAYA && y > orillaPlaya(mundo) - OLA

/** Todo lo del catálogo que va por el mar. Uno nuevo se añade aquí. */
const DEL_MAR = ['barco-fantasma', 'crucero', 'delfines', 'moto-agua', 'jabega', 'peces', 'tiburon', 'calamar', 'zambullida', 'pelea']

/** Pinta el evento entero de verdad y devuelve lo que ha caído en la arena. */
async function enLaArena(s: Sorpresa, forma: number, ancho: number): Promise<string[]> {
  const [{ malaga }, { calcularAmbiente }] = await Promise.all([import('./malaga'), import('./Paisaje')])
  const fallos: string[] = []
  let cuando = 0
  const origen = origenVisible(ancho)
  const mirar = (x: number, y: number) => {
    const [a, b] = [Math.round(x), Math.round(y)]
    if (a >= 0 && a < ancho && b < 132 && enArena(a + origen, b)) fallos.push(`t ${cuando}: ${a + origen},${b}`)
  }
  const espia = (p: Pincel): Pincel => ({
    ...p,
    punto: (x, y, ...resto) => { mirar(x, y); p.punto(x, y, ...resto) },
    linea: (x0, y0, x1, y1, ...resto) => { for (let k = 0; k <= 20; k++) mirar(x0 + ((x1 - x0) * k) / 20, y0 + ((y1 - y0) * k) / 20); p.linea(x0, y0, x1, y1, ...resto) },
    poner: (capa, x, y, ...resto) => {
      for (let j = 0; j < capa.alto; j++) for (let i = 0; i < capa.ancho; i++) if (capa.datos[j * capa.ancho + i]) mirar(x + i, y + j)
      p.poner(capa, x, y, ...resto)
    },
  })
  const espiado: Sorpresa = { ...s, montar: (l) => { const n = s.montar(l); return { ...n, pintar: (p, t) => n.pintar(espia(p), t) } } }
  const escena = malaga.montar(ancho)
  escena.preparar(calcularAmbiente(new Date(2026, 6, 10, 0, s.id === 'barco-fantasma' ? 1330 : 780), 'despejado', { latitud: 36.72, longitud: -4.42 }))
  const e: EnEscena = { sorpresa: espiado, forma, semilla: 12345, t: 0, dura: Infinity }
  escena.actuar([e])
  for (let t = 0; t < e.dura; t += 5) {
    e.t = cuando = t
    escena.pintar({ putImageData: () => undefined } as never, t)
  }
  return fallos
}

describe('lo del mar va por el mar', () => {
  it.each(DEL_MAR)('%s no pisa la playa', async (id) => {
    const s = CATALOGO.find((x) => x.id === id)!
    for (const ancho of ANCHOS) for (let f = 0; f < (s.formas?.length ?? 1); f++) {
      const fallos = await enLaArena(s, f, ancho)
      expect(fallos.slice(0, 3).concat(fallos.slice(-1)), `ancho ${ancho}, ${fallos.length} píxeles`).toEqual([])
    }
  })
  it('los barcos de siempre flotan por encima de la orilla en todo su recorrido', () => {
    for (const b of crearBarcos()) {
      expect(b.flotacion).toBeGreaterThan(ORILLA - 4)
      for (let x = PLAYA; x < MUNDO; x++) expect(b.flotacion - 1, `en ${x}`).toBeLessThanOrEqual(orillaPlaya(x) - OLA)
    }
  })
})
