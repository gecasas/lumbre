import { expect, it } from 'vitest'
import { TODOS_LOS_DIAS, UNO, type Habito, type Pausa, type TipoHabito } from '../habitos/tipos'
import type { Fecha } from '../reloj/fechas'
import { casillas, enumerar, recaidasEl, tono } from './ano'

const HOY = '2026-12-23'
function habito(id: number, desde: Fecha, registros: Record<Fecha, number>, tipo: TipoHabito = 'si_no', dias = TODOS_LOS_DIAS): Habito {
  return {
    id, orden: id, sitio: null, nombre: 'Leer', tipo, color: 'coral', unidad: '', paso: UNO, enRueda: true, enTarjeta: false,
    configs: [{ desde, activo: true, dias, margen: 0, meta: tipo === 'contador' ? 800 : UNO }], registros: new Map(Object.entries(registros)), noHechos: new Set(),
  }
}
const pausa: Pausa = { id: 1, desde: '2026-12-10', hasta: '2026-12-11', motivo: 'viaje', nota: '' }
const ver = (h: Habito[], dia: Fecha, pausas: Pausa[] = []) => casillas(h, pausas, dia, dia, HOY)[0]!

it('un año tiene una casilla por día, también el bisiesto', () => {
  expect(casillas([], [], '2026-01-01', '2026-12-31', HOY)).toHaveLength(365)
  const bisiesto = casillas([], [], '2028-01-01', '2028-12-31', HOY)
  expect([bisiesto.length, bisiesto[59]!.dia, bisiesto.at(-1)!.dia]).toEqual([366, '2028-02-29', '2028-12-31'])
})

it('cada día dice qué parte se cumplió de lo que tocaba', () => {
  const si = habito(1, '2026-12-01', { '2026-12-21': UNO })
  const agua = habito(2, '2026-12-05', { '2026-12-21': 400, '2026-12-22': 800 }, 'contador')
  expect(ver([si, agua], '2026-12-21')).toMatchObject({ clase: 'dia', parte: 0.75, hechos: 1, tocaban: 2 })
  expect(ver([si, agua], '2026-12-22')).toMatchObject({ parte: 0.5, hechos: 1, tocaban: 2 })
  expect(ver([si, agua], '2026-12-02'), 'agua aún no había empezado').toMatchObject({ parte: 0, tocaban: 1 })
  expect(ver([si, agua], '2026-11-30')).toMatchObject({ clase: 'vacio' })
  expect(ver([si, agua], HOY), 'hoy cuenta lo que se lleva').toMatchObject({ clase: 'dia', parte: 0 })
})

it('las pausas van aparte y el futuro queda vacío, aunque haya una pausa prevista', () => {
  const si = habito(1, '2026-12-01', {})
  expect(ver([si], '2026-12-10', [pausa])).toMatchObject({ clase: 'pausa', enPausa: true })
  expect(ver([si], '2026-12-12', [pausa])).toMatchObject({ clase: 'dia' })
  expect(ver([si], '2026-12-24', [{ ...pausa, hasta: null }])).toMatchObject({ clase: 'futuro' })
})

it('en pausa solo entra lo hecho, y lo demás no baja el color', () => {
  const PAUSADO = '2026-12-10'
  const leer = habito(1, '2026-12-01', { [PAUSADO]: UNO })
  const correr = habito(2, '2026-12-01', {})
  const agua = (v: number) => habito(3, '2026-12-01', { [PAUSADO]: v }, 'contador')
  const dejar = habito(4, '2026-12-01', { [PAUSADO]: UNO }, 'dejar')
  expect(ver([leer, correr, dejar], PAUSADO, [pausa])).toMatchObject({ clase: 'dia', parte: 1, hechos: 1, tocaban: 1, recaidas: [], enPausa: true })
  expect(ver([leer, agua(400)], PAUSADO, [pausa]), 'un contador a medias no baja nada').toMatchObject({ parte: 1, hechos: 1, tocaban: 1 })
  expect(ver([leer, agua(800)], PAUSADO, [pausa])).toMatchObject({ parte: 1, hechos: 2, tocaban: 2 })
  expect(ver([correr, agua(400), dejar], PAUSADO, [pausa])).toMatchObject({ clase: 'pausa' })
  expect(ver([leer, correr], PAUSADO), 'sin pausa, como siempre').toMatchObject({ parte: 0.5, hechos: 1, tocaban: 2, enPausa: false })
})

it('un día que no toca no cuenta en contra, pero hacerlo cuenta a favor', () => {
  const lunes = habito(1, '2026-12-01', { '2026-12-07': UNO, '2026-12-16': UNO }, 'si_no', 1)
  expect(ver([lunes], '2026-12-15')).toMatchObject({ clase: 'vacio' })
  expect(ver([lunes], '2026-12-16')).toMatchObject({ clase: 'dia', parte: 1 })
})

it('«dejar algo» no hace bueno un día sin apuntar nada, salvo que no haya otra cosa', () => {
  const dejar = habito(2, '2026-12-01', { '2026-12-20': UNO }, 'dejar')
  expect(ver([habito(1, '2026-12-01', {}), dejar], '2026-12-15')).toMatchObject({ parte: 0, tocaban: 1 })
  expect(ver([dejar], '2026-12-15')).toMatchObject({ parte: 1 })
  expect(ver([dejar], '2026-12-20')).toMatchObject({ parte: 0 })
})

it('al cambiar un hábito, su casilla cambia aunque los demás salgan de lo ya calculado', () => {
  const [a, b] = [habito(1, '2026-12-01', {}), habito(2, '2026-12-01', { '2026-12-21': UNO })]
  expect(ver([a, b], '2026-12-21').parte).toBe(0.5)
  expect(ver([{ ...a, registros: new Map([['2026-12-21', UNO]]) }, b], '2026-12-21').parte).toBe(1)
  expect(ver([a, b], '2026-12-21', [{ ...pausa, hasta: null }])).toMatchObject({ parte: 1, tocaban: 1 })
  expect(ver([a, b], '2026-12-22', [{ ...pausa, hasta: null }]).clase).toBe('pausa')
})

it('el tono más alto es solo para los días completos', () => {
  expect([0, 0.01, 0.33, 0.34, 0.66, 0.67, 0.99, 1].map(tono)).toEqual([0, 1, 1, 2, 2, 3, 3, 4])
})

it('la marca sale solo por recaer en algo que se deja, y dice en qué', () => {
  const con = (h: Habito, nombre: string, margen: 0 | 1 = 0): Habito => ({ ...h, nombre, configs: [{ ...h.configs[0]!, margen }] })
  const leer = habito(1, '2026-12-05', { '2026-12-19': UNO, '2026-12-20': UNO })
  const fumar = con(habito(4, '2026-12-01', { '2026-12-19': UNO, '2026-12-21': UNO, [HOY]: UNO }, 'dejar'), 'Fumar')
  const dulces = con(habito(5, '2026-12-01', { '2026-12-19': UNO }, 'dejar'), 'Dulces')
  // Un hábito diario sin hacer no la pone nunca, con margen o sin él.
  expect(ver([leer], '2026-12-21').recaidas).toEqual([])
  expect(ver([con(leer, 'Leer', 1)], '2026-12-22').recaidas).toEqual([])
  // Va por su lado del color: con todo hecho puede salir, y sin nada hecho puede no salir.
  expect(ver([leer, fumar, dulces], '2026-12-19')).toMatchObject({ parte: 1, hechos: 1, tocaban: 1, recaidas: ['Fumar', 'Dulces'] })
  expect(ver([leer, fumar], '2026-12-22')).toMatchObject({ parte: 0, hechos: 0, tocaban: 1, recaidas: [] })
  expect(ver([leer, fumar], '2026-12-21')).toMatchObject({ parte: 0, recaidas: ['Fumar'] })
  expect(ver([fumar], HOY).recaidas, 'hoy ya ha pasado').toEqual(['Fumar'])
  expect(ver([fumar], '2026-12-24').recaidas).toEqual([])
  expect(ver([con(habito(6, '2026-12-01', { '2026-12-10': UNO }, 'dejar'), 'Fumar')], '2026-12-10', [pausa]).recaidas, 'en pausa').toEqual([])
  expect([recaidasEl([leer, fumar], [], '2026-12-19', HOY), recaidasEl([leer], [], '2026-12-21', HOY)]).toEqual([['Fumar'], []])
})

it('los nombres se enumeran como se dirían', () => {
  expect([[], ['a'], ['a', 'b'], ['a', 'b', 'c'], ['a', 'b', 'c', 'd', 'e']].map((n) => enumerar(n))).toEqual(['', 'a', 'a y b', 'a, b y c', 'a, b, c y 2 más'])
})
