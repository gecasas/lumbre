import { expect, it } from 'vitest'
import { epocaDe, epocaForzada, ESTACIONES, estacionEn, NIEVE_LLENA, nieveQueToca, siguienteNieve } from './estacion'

const dia = (m: number, d: number, a = 2026) => epocaDe(new Date(a, m - 1, d, 23, 30))

it('cada fecha tiene su estación, también al cambiar de año', () => {
  expect([[1, 15], [3, 19], [3, 20], [5, 1], [6, 21], [8, 1], [9, 22], [11, 1], [12, 20], [12, 21], [12, 31]].map(([m, d]) => dia(m!, d!).principal)).toEqual([
    'invierno', 'invierno', 'primavera', 'primavera', 'verano', 'verano', 'otono', 'otono', 'otono', 'invierno', 'invierno',
  ])
})

it('se pasa de una a otra poco a poco, sin saltos en ningún día del año', () => {
  let antes = dia(1, 1)
  for (let i = 1; i <= 730; i++) {
    const e = epocaDe(new Date(2026, 0, 1 + i, 12))
    expect(ESTACIONES.reduce((n, x) => n + e.pesos[x], 0)).toBeCloseTo(1)
    for (const x of ESTACIONES) expect(Math.abs(e.pesos[x] - antes.pesos[x]), `día ${i}, ${x}`).toBeLessThanOrEqual(0.07)
    antes = e
  }
  expect(dia(9, 22).pesos).toMatchObject({ verano: 0.5, otono: 0.5 })
  expect(dia(11, 1).pesos.otono).toBe(1)
})

it('a mitad del cambio, unas hojas ya han cambiado y otras no', () => {
  const e = dia(9, 22)
  const puntos = Array.from({ length: 900 }, (_, i) => estacionEn(e, i % 30, Math.floor(i / 30)))
  const cambiados = puntos.filter((p) => p === 'otono').length
  expect(cambiados).toBeGreaterThan(350)
  expect(cambiados).toBeLessThan(550)
  expect(new Set(puntos)).toEqual(new Set(['verano', 'otono']))
})

it('las luces de Navidad y la feria, solo en sus fechas', () => {
  expect([[11, 26], [11, 27], [12, 25], [1, 6], [1, 7], [8, 13], [8, 14], [8, 22], [8, 23]].map(([m, d]) => dia(m!, d!).fiesta)).toEqual([null, 'navidad', 'navidad', 'navidad', null, null, 'feria', 'feria', null])
  expect(epocaForzada('navidad')).toMatchObject({ principal: 'invierno', fiesta: 'navidad' })
})

it('la nieve se va al empezar la lluvia y vuelve poco a poco', () => {
  const invierno = epocaForzada('invierno')
  expect([nieveQueToca(invierno, 'agua'), nieveQueToca(epocaForzada('verano'), undefined), nieveQueToca(epocaForzada('verano'), 'nieve')]).toEqual([0, 0, NIEVE_LLENA])
  const puesta = nieveQueToca(invierno, undefined)
  expect(puesta).toBeGreaterThan(0)
  expect(puesta, 'si nieva hay más').toBeLessThan(NIEVE_LLENA)
  const tarda = (de: number, a: number, deprisa = false) => {
    let [n, tic] = [de, 0]
    while (n !== a) n = siguienteNieve(n, a, ++tic, deprisa)
    return tic / 12
  }
  expect(tarda(NIEVE_LLENA, 0)).toBeLessThan(30)
  expect(tarda(puesta, 0)).toBeGreaterThan(8)
  expect(tarda(0, puesta)).toBeGreaterThan(120)
  expect(tarda(0, puesta, true)).toBeLessThan(10)
})
