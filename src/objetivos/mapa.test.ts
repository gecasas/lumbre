import { describe, expect, it } from 'vitest'
import { ANCHO_DOBLE, dibujarMapa, OBJETIVO, PASO } from './mapa'
import type { Objetivo } from './tipos'

const o = (id: number, pasos: number, hechos = 0): Objetivo => ({
  id, nombre: `O${id}`, color: 'menta', nota: '', archivado: false, pasos: Array.from({ length: pasos }, (_, i) => ({ id: id * 100 + i, texto: 'x', hecho: i < hechos ? '2026-12-01' : null })),
})
const VARIOS = [o(1, 6, 2), o(2, 0), o(3, 3, 3), o(4, 1), o(5, 12)]

describe('el mapa mental', () => {
  it.each([ANCHO_DOBLE, 672])('con %i píxeles, nada se pisa ni se sale', (ancho) => {
    const m = dibujarMapa(VARIOS, ancho)
    const cajas = [
      { ...m.centro, ancho: 72, alto: 72 },
      ...m.ramas.flatMap((r) => [{ x: r.x, y: r.y, ...OBJETIVO }, ...r.pasos.map((p) => ({ x: p.x, y: p.y, ...PASO }))]),
    ]
    expect(cajas).toHaveLength(1 + 5 + 22)
    for (const [i, a] of cajas.entries()) {
      expect(a.x >= 0 && a.y >= 0 && a.x + a.ancho <= m.ancho && a.y + a.alto <= m.alto && a.x % 3 === 0 && a.y % 3 === 0, JSON.stringify(a)).toBe(true)
      for (const b of cajas.slice(i + 1)) expect(a.x < b.x + b.ancho && b.x < a.x + a.ancho && a.y < b.y + b.alto && b.y < a.y + a.alto, JSON.stringify([a, b])).toBe(false)
    }
    expect(m.ancho).toBeLessThanOrEqual(ancho)
  })
  it('reparte a los dos lados si cabe, y con uno solo no deja medio mapa vacío', () => {
    const lados = new Set(dibujarMapa(VARIOS, ANCHO_DOBLE).ramas.map((r) => r.x))
    expect(lados.size).toBe(2)
    expect(new Set(dibujarMapa(VARIOS, 700).ramas.map((r) => r.x)).size).toBe(1)
    expect(dibujarMapa([o(1, 4)], ANCHO_DOBLE).centro.x).toBe(0)
  })
  it('un enlace por objetivo y por paso, y el color solo en lo hecho', () => {
    const m = dibujarMapa(VARIOS, ANCHO_DOBLE)
    expect(m.enlaces).toHaveLength(5 + 22)
    // Dos del primero, tres del tercero y la rama de este, que está completo.
    expect(m.enlaces.filter((e) => e.color)).toHaveLength(6)
  })
})
