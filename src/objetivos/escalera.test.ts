import { expect, it } from 'vitest'
import { encendidos, largoDe, MAXIMO, trazarEscalera } from './escalera'

const TODAS = Array.from({ length: 40 }, (_, i) => i + 1)

it('los peldaños suben siempre, sin huecos y hasta el borde', () => {
  for (const n of TODAS) {
    const t = trazarEscalera(n)
    expect(t.peldanos).toHaveLength(Math.min(n, MAXIMO))
    t.peldanos.forEach((p, i) => {
      const antes = t.peldanos[i - 1]
      expect(p.x, `${n}: ${i}`).toBe(antes ? antes.x + antes.ancho : 0)
      expect(p.ancho).toBeGreaterThanOrEqual(1)
      expect(p.alto).toBeGreaterThanOrEqual(antes?.alto ?? 1)
    })
    const ultimo = t.peldanos.at(-1)!
    expect(ultimo.x + ultimo.ancho).toBe(t.ancho)
    expect(t.meta.alto).toBe(ultimo.alto)
    expect(t.alto).toBeGreaterThan(ultimo.alto)
  }
})

it('cuanto más largo, más detalle', () => {
  expect([1, 3, 4, 7, 8, 30].map(largoDe)).toEqual(['corto', 'corto', 'medio', 'medio', 'largo', 'largo'])
  expect([1, 2, 3].map((n) => trazarEscalera(n).adornos.length)).toEqual([0, 0, 0])
  expect([4, 5, 6, 7].map((n) => trazarEscalera(n).adornos.length)).toEqual([1, 1, 1, 1])
  expect([8, 12, 16, 24].map((n) => trazarEscalera(n).adornos.length)).toEqual([1, 2, 3, 5])
  // Un descansillo se nota: es más ancho que un peldaño, y se enciende al pisarlo.
  const { peldanos, adornos } = trazarEscalera(12)
  expect(adornos.map((a) => a.en)).toEqual([4, 8])
  expect(peldanos[3]!.ancho).toBeGreaterThan(peldanos[2]!.ancho)
})

it('agrupados, el último solo se enciende con todo hecho', () => {
  expect([encendidos(5, 3), encendidos(48, 47), encendidos(48, 48), encendidos(48, 24)]).toEqual([3, MAXIMO - 1, MAXIMO, MAXIMO / 2])
})
