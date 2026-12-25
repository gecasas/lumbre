import { expect, it } from 'vitest'
import { renglones, tiempos } from './renglones'

it('los trozos del mismo renglón son una sola raya, y cada renglón tiene la suya', () => {
  const t = (x: number, y: number, ancho: number, alto = 24) => ({ x, y, ancho, alto })
  expect(renglones([t(0, 0, 100), t(108, 2, 40, 20), t(0, 27, 60), t(0, 54, 0)])).toEqual([t(0, 0, 148), t(0, 27, 60)])
  expect(renglones([])).toEqual([])
})

it('se tacha un renglón detrás de otro, y ni el más largo se eterniza', () => {
  const { tramos, total } = tiempos([400, 200])
  expect(tramos[1]!.espera).toBeCloseTo(tramos[0]!.dura)
  expect(tramos[1]!.espera + tramos[1]!.dura).toBeCloseTo(total)
  expect(tramos[0]!.dura).toBeCloseTo(tramos[1]!.dura * 2)
  expect([tiempos([20]).total, tiempos([900, 900, 900]).total, tiempos([]).total]).toEqual([260, 800, 0])
})
