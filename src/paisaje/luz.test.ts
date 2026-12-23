import { expect, it } from 'vitest'
import { luzPorAltura } from './luz'

it('cada extremo cae en su momento', () => {
  expect(luzPorAltura(-40, true)).toMatchObject({ desde: 'noche', mezcla: 0 })
  expect(luzPorAltura(50, true).desde).toBe('dia')
  expect(luzPorAltura(-1, true)).toMatchObject({ desde: 'alba', mezcla: 0 })
  expect(luzPorAltura(2, false)).toMatchObject({ desde: 'atardecer', mezcla: 0 })
  expect(luzPorAltura(-6, false)).toMatchObject({ desde: 'crepusculo', mezcla: 0 })
})

it('mezcla por escalones, nunca en continuo', () => {
  const pasos = new Set<number>()
  for (let a = -13; a < -1; a += 0.05) pasos.add(luzPorAltura(a, true).mezcla)
  expect(pasos.size).toBe(7)
})
