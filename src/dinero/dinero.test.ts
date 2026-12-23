import { describe, expect, it } from 'vitest'
import { balanceDe, evolucion, limiteDe, notaDinero, problemaMovimiento, reparto, sumarMeses } from './cuentas'
import { leerEuros, mostrarEuros, paraEditarEuros } from './euros'
import type { Movimiento } from './tipos'

const m = (fecha: string, centimos: number, categoriaId: number | null = null): Movimiento => ({ id: 1, fecha, concepto: 'x', centimos, categoriaId })
const LISTA = [m('2026-12-01', 160000), m('2026-12-31', -1010, 1), m('2026-12-05', -2020, 2), m('2026-12-06', -1010, 1), m('2026-12-07', -500), m('2026-11-30', -9999), m('2027-01-01', -7777)]

describe('euros escritos a mano', () => {
  it.each([['12', 1200], ['12,5', 1250], ['12.50', 1250], ['0,05', 5], ['1.234,56', 123456], ['1.234', 123400], ['1234,5 €', 123450], ['1.000.000', 100000000], [' 19,99 ', 1999]])('%s', (texto, centimos) => expect(leerEuros(texto)).toBe(centimos))
  it.each(['', '0', '0,00', '-5', '12,345', '1,2,3', '12.3456', 'abc', '1.23,4', '9999999999999'])('no vale: «%s»', (texto) => expect(leerEuros(texto)).toBeNull())
  it('19,99 y 0,29 no pierden un céntimo', () => {
    // 0,29 × 100 da 28,999… si se calcula con decimales.
    for (let c = 1; c < 3000; c++) expect(leerEuros(paraEditarEuros(c))).toBe(c)
  })
  it('se muestran como en España', () => expect(mostrarEuros(-123450).replace(/\s/g, ' ')).toBe('-1.234,50 €'))
})

describe('las cuentas', () => {
  it('el balance de un mes no mezcla los de al lado', () => {
    expect(balanceDe(LISTA, '2026-12')).toEqual({ mes: '2026-12', ingresos: 160000, gastos: 4540, balance: 155460 })
    expect(balanceDe([], '2026-12').balance).toBe(0)
  })
  it('seis meses, también al cambiar de año y sin movimientos', () => {
    expect(evolucion(LISTA, '2027-01').map((b) => [b.mes, b.gastos])).toEqual([['2026-08', 0], ['2026-09', 0], ['2026-10', 0], ['2026-11', 9999], ['2026-12', 4540], ['2027-01', 7777]])
    expect([sumarMeses('2026-01', -1), sumarMeses('2026-12', 1), sumarMeses('2026-06', 13)]).toEqual(['2025-12', '2027-01', '2027-07'])
  })
  it('reparte el gasto por categorías, de más a menos', () => {
    const r = reparto(LISTA, '2026-12')
    expect(r.map((p) => [p.categoriaId, p.centimos])).toEqual([[1, 2020], [2, 2020], [null, 500]])
    expect(r.reduce((a, p) => a + p.parte, 0)).toBeCloseTo(1)
    expect(reparto(LISTA, '2026-10')).toEqual([])
  })
})

describe('el límite', () => {
  const limites = [{ desde: '2027-01-01', centimos: null }, { desde: '2026-11-01', centimos: 4000 }]
  it('vale desde su mes, y cambiarlo no toca los anteriores', () => {
    expect(['2026-10', '2026-11', '2026-12', '2027-01', '2027-05'].map((x) => limiteDe(limites, x))).toEqual([null, 4000, 4000, null, null])
  })
  it('la nota es 1 dentro del límite y 0 al doble; sin límite no hay nota', () => {
    expect(notaDinero([m('2026-12-01', -3000)], limites, '2026-12-23')).toBe(1)
    expect(notaDinero([m('2026-12-01', -6000)], limites, '2026-12-23')).toBe(0.5)
    expect(notaDinero([m('2026-12-01', -20000)], limites, '2026-12-23')).toBe(0)
    expect(notaDinero(LISTA, limites, '2027-01-02')).toBeUndefined()
  })
})

it('dice qué falta para guardar', () => {
  expect(problemaMovimiento(m('2026-12-01', -5))).toBeNull()
  for (const mal of [{ concepto: '' }, { fecha: '' }, { centimos: 0 }, { centimos: 1.5 }]) expect(problemaMovimiento({ ...m('2026-12-01', -5), ...mal }), JSON.stringify(mal)).not.toBeNull()
})
