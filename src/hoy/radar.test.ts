import { expect, it } from 'vitest'
import { dibujarRadar, recta } from './radar'

it('la recta no deja huecos y acaba donde debe', () => {
  const celdas = recta([0, 0], [7, 3])
  expect([celdas[0], celdas.at(-1), celdas.length]).toEqual([[0, 0], [7, 3], 8])
  for (let i = 1; i < celdas.length; i++) expect(Math.max(Math.abs(celdas[i]![0] - celdas[i - 1]![0]), Math.abs(celdas[i]![1] - celdas[i - 1]![1]))).toBe(1)
  expect(recta([2, 2], [2, 2])).toEqual([[2, 2]])
})

it('cada valor va en su eje, el primero arriba y en el sentido del reloj', () => {
  const { vertices, relleno } = dibujarRadar([1, 0.5, 0, 1], 40, 10)
  // El cero se separa apenas del centro, para que se vea en qué eje está.
  expect(vertices).toEqual([[50, 10], [70, 50], [50, 52], [10, 50]])
  expect(relleno).toContain('M')
})
