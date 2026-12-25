/** Pinta de verdad todos los eventos, con cada forma, sin navegador. */
import { beforeAll, expect, it } from 'vitest'
import { CATALOGO } from './catalogo'
import type { EnEscena } from './escena'
import { esGrande, type Sorpresa } from './sorpresa'

class Imagen {
  readonly data: Uint8ClampedArray
  constructor(readonly width: number, readonly height: number) {
    this.data = new Uint8ClampedArray(width * height * 4)
  }
}
beforeAll(() => void Object.assign(globalThis, { ImageData: Imagen }))

const casos = CATALOGO.flatMap((s) => (s.formas ?? ['']).map((forma, i) => [`${s.id} ${forma}`.trim(), s, i] as const))
const ANCHO = 427

async function preparar(minutos: number) {
  const [{ malaga }, { calcularAmbiente }] = await Promise.all([import('./malaga'), import('./Paisaje')])
  const montar = (s: Sorpresa, forma: number, ancho = ANCHO) => {
    const escena = malaga.montar(ancho)
    escena.preparar(calcularAmbiente(new Date(2026, 6, 10, 0, minutos), 'despejado', { latitud: 36.72, longitud: -4.42 }))
    const e: EnEscena = { sorpresa: s, forma, semilla: 12345, t: 0, dura: Infinity }
    escena.actuar([e])
    return { escena, e }
  }
  return montar
}

it.each(casos)('%s: se monta, se pinta entero y dura lo razonable', async (_, s, forma) => {
  const montar = await preparar(s.nivel === 'fecha' || s.id === 'fuegos' ? 1330 : 780)
  let datos: Uint8ClampedArray | undefined
  const ctx = { putImageData: (i: { data: Uint8ClampedArray }) => (datos = i.data) } as never
  const { escena, e } = montar(s, forma)
  // De ocho segundos a minuto y medio: ni un parpadeo ni una película.
  expect(e.dura).toBeGreaterThan(12 * 5)
  expect(e.dura).toBeLessThan(12 * (esGrande(s) ? 95 : 75))
  expect(Number.isInteger(e.dura)).toBe(true)

  // Luz media de la imagen: tres subidas y bajadas grandes en un segundo serían un destello.
  const luces: number[] = []
  let cambia = 0
  let antes: Uint32Array | undefined
  for (let t = 0; t < e.dura; t++) {
    e.t = t
    escena.pintar(ctx, 5000 + t)
    let suma = 0
    for (let i = 0; i < datos!.length; i += 52) suma += datos![i]! + datos![i + 1]! + datos![i + 2]!
    luces.push(suma / (datos!.length / 52) / 3)
    const ahora = new Uint32Array(datos!.buffer.slice(0))
    if (antes && t % 12 === 0) for (let i = 0; i < ahora.length; i += 7) if (ahora[i] !== antes[i]) cambia++
    if (t % 12 === 0) antes = ahora
  }
  expect(cambia, 'algo se mueve').toBeGreaterThan(0)
  for (let i = 0; i + 12 < luces.length; i++) {
    let giros = 0
    let extremo = luces[i]!
    let sentido = 0
    for (let k = 1; k <= 12; k++) {
      const d = luces[i + k]! - extremo
      if (Math.abs(d) < 5) continue
      if (sentido && Math.sign(d) !== sentido) giros++
      sentido = Math.sign(d)
      extremo = luces[i + k]!
    }
    expect(giros, `destellos hacia el fotograma ${i}`).toBeLessThan(5)
  }
  // Y con la ventana estrecha o muy ancha tampoco se rompe.
  for (const ancho of [280, 853]) {
    const otra = montar(s, forma, ancho)
    for (let t = 0; t < otra.e.dura; t += 9) {
      otra.e.t = t
      otra.escena.pintar(ctx, t)
    }
    expect(otra.e.dura).toBeLessThan(12 * 130)
  }
})
