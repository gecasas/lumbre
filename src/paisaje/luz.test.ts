import { expect, it } from 'vitest'
import { dorado, luzPorAltura } from './luz'

it('cada extremo cae en su momento', () => {
  expect(luzPorAltura(-40, true)).toMatchObject({ desde: 'noche', mezcla: 0 })
  expect(luzPorAltura(50, true).desde).toBe('dia')
  expect(luzPorAltura(1, true)).toMatchObject({ desde: 'alba', mezcla: 0 })
  expect(luzPorAltura(0, false)).toMatchObject({ desde: 'atardecer', mezcla: 0 })
  expect(luzPorAltura(-6, false)).toMatchObject({ desde: 'crepusculo', mezcla: 0 })
})

it('mezcla por escalones, nunca en continuo', () => {
  const pasos = new Set<number>()
  for (let a = -6; a < 1; a += 0.05) pasos.add(luzPorAltura(a, true).mezcla)
  expect(pasos.size).toBe(7)
})

it('la luz es dorada con el sol recién salido o a punto de ponerse, y solo entonces', () => {
  for (const manana of [true, false]) {
    expect(dorado(luzPorAltura(3, manana))).toBe(1)
    expect(dorado(luzPorAltura(30, manana))).toBe(0)
    expect(dorado(luzPorAltura(-20, manana))).toBe(0)
  }
})
