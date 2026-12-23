import { describe, expect, it } from 'vitest'
import { sumarDias, type Fecha } from '../reloj/fechas'
import { ayerSinMarcar, verHabito } from './ayer'
import { leerCantidad, mostrar, paraEditar } from './cantidades'
import { evaluar } from './racha'
import { TODOS_LOS_DIAS, UNO, type Config, type Habito, type Pausa } from './tipos'

// Miércoles 7 de octubre de 2026. Ayer, martes.
const HOY = '2026-10-07'
const [ANTEAYER, AYER, MANANA] = [sumarDias(HOY, -2), sumarDias(HOY, -1), sumarDias(HOY, 1)] as [Fecha, Fecha, Fecha]
const CINCO = Array.from({ length: 5 }, (_, i) => sumarDias(ANTEAYER, i - 4))

function habito(hechos: Fecha[], otros: Partial<Habito> = {}, config: Partial<Config> = {}): Habito {
  return {
    id: 1, orden: 1, sitio: null, nombre: 'Leer', tipo: 'si_no', color: 'coral', unidad: '', paso: UNO, enRueda: true, enTarjeta: false,
    configs: [{ desde: CINCO[0]!, activo: true, dias: TODOS_LOS_DIAS, margen: 0, meta: UNO, ...config }],
    registros: new Map(hechos.map((f) => [f, UNO])), noHechos: new Set(), ...otros,
  }
}
const pausa = (desde: Fecha, hasta: Fecha | null): Pausa => ({ id: 1, desde, hasta, motivo: 'viaje', nota: '' })

describe('cuándo se pregunta por ayer', () => {
  it('si tocaba y no hay nada anotado', () => {
    expect(ayerSinMarcar(habito(CINCO), [], HOY)).toBe(true)
    expect(ayerSinMarcar(habito([...CINCO, AYER]), [], HOY)).toBe(false)
  })
  it('no, si ya se contestó «No lo hice»', () => expect(ayerSinMarcar(habito(CINCO, { noHechos: new Set([AYER]) }), [], HOY)).toBe(false))
  it('no, si ayer no tocaba', () => expect(ayerSinMarcar(habito(CINCO, {}, { dias: 0b1111101 }), [], HOY)).toBe(false))
  it('sí, si no tocaba pero salió con el aviso', () => {
    // Solo tocan los lunes, con margen 1: fallado el lunes, el martes avisaba.
    const h = habito(CINCO.slice(0, 4), {}, { dias: 0b0000001, margen: 1 })
    expect(evaluar(h, [], AYER, AYER).aviso).toBe(true)
    expect(ayerSinMarcar(h, [], HOY)).toBe(true)
  })
  it('no, en un día en pausa', () => {
    expect(ayerSinMarcar(habito(CINCO), [pausa(AYER, AYER)], HOY)).toBe(false)
    expect(ayerSinMarcar(habito(CINCO), [pausa(AYER, null)], HOY)).toBe(false)
  })
  it('no, en «dejar algo», archivado o si empezó hoy', () => {
    expect(ayerSinMarcar(habito([], { tipo: 'dejar' }), [], HOY)).toBe(false)
    const h = habito(CINCO)
    expect(ayerSinMarcar({ ...h, configs: [...h.configs, { ...h.configs[0]!, desde: HOY, activo: false }] }, [], HOY)).toBe(false)
    expect(ayerSinMarcar(habito([], {}, { desde: HOY }), [], HOY)).toBe(false)
  })
  it('un valor por debajo de la meta también es una respuesta', () => {
    const h = habito(CINCO, { tipo: 'contador' }, { meta: 800 })
    expect(ayerSinMarcar(h, [], HOY)).toBe(true)
    expect(ayerSinMarcar({ ...h, registros: new Map([...h.registros, [AYER, 300]]) }, [], HOY)).toBe(false)
  })
})

describe('el fuego mientras ayer está pendiente', () => {
  const pendiente = { racha: 5, modo: 'apagado', pendienteDeAyer: true }

  it('apagado y con el número anterior, aunque el cálculo ya dé 0', () => {
    const { fuego, situacion } = verHabito(habito(CINCO), [], HOY, HOY)
    expect(fuego).toEqual(pendiente)
    expect(situacion.racha).toBe(0)
  })
  it('sigue así aunque hoy ya esté marcado', () => expect(verHabito(habito([...CINCO, HOY]), [], HOY, HOY).fuego).toEqual(pendiente))
  it('igual al mirar ayer, pero no al mirar otro día', () => {
    expect(verHabito(habito(CINCO), [], AYER, HOY).fuego).toEqual(pendiente)
    expect(verHabito(habito(CINCO), [], ANTEAYER, HOY).fuego).toEqual({ racha: 5, modo: 'encendido', pendienteDeAyer: false })
  })
  it('«Hecho» la recupera', () => expect(verHabito(habito([...CINCO, AYER]), [], HOY, HOY).fuego).toMatchObject({ racha: 6, pendienteDeAyer: false }))
  it('«No lo hice» la enseña perdida', () => {
    expect(verHabito(habito(CINCO, { noHechos: new Set([AYER]) }), [], HOY, HOY).fuego).toEqual({ racha: 0, modo: 'apagado', pendienteDeAyer: false })
  })
  it('al acabar hoy, también', () => expect(verHabito(habito(CINCO), [], MANANA, MANANA).fuego).toMatchObject({ racha: 0, pendienteDeAyer: false }))
  it('dentro del margen no hay nada que perder: la racha se ve normal', () => {
    const h = habito(CINCO, {}, { margen: 1 })
    expect(ayerSinMarcar(h, [], HOY)).toBe(true)
    expect(verHabito(h, [], HOY, HOY).fuego).toEqual({ racha: 5, modo: 'apagado', pendienteDeAyer: false })
  })
  it('«No lo hice» no cambia ningún cálculo', () => {
    for (const dia of [AYER, HOY, MANANA]) expect(evaluar(habito(CINCO, { noHechos: new Set([AYER]) }), [], dia, dia)).toEqual(evaluar(habito(CINCO), [], dia, dia))
  })
})

describe('cuándo está encendido', () => {
  it('hoy, solo si está marcado', () => {
    expect(verHabito(habito([...CINCO, AYER]), [], HOY, HOY).fuego.modo).toBe('apagado')
    expect(verHabito(habito([...CINCO, AYER, HOY]), [], HOY, HOY).fuego).toMatchObject({ racha: 7, modo: 'encendido' })
  })
  it('si hoy no toca, sigue encendido; en pausa, ni encendido ni apagado', () => {
    expect(verHabito(habito([...CINCO, AYER], {}, { dias: 0b1111011 }), [], HOY, HOY).fuego.modo).toBe('encendido')
    expect(verHabito(habito([...CINCO, AYER]), [pausa(HOY, null)], HOY, HOY).fuego).toMatchObject({ racha: 6, modo: 'pausa' })
  })
})

it('las cantidades se leen con coma o punto y se guardan en centésimas', () => {
  expect(['7,5', '7.5', ' 8 ', '0', '0,25', '1234,5'].map(leerCantidad)).toEqual([750, 750, 800, 0, 25, 123450])
  expect(['', '-1', 'ocho', '1,234', '1.234,5', '7,5h', ','].map(leerCantidad)).toEqual(Array(7).fill(null))
  expect([mostrar(750), mostrar(800), paraEditar(1000050), leerCantidad(paraEditar(1000050))]).toEqual(['7,5', '8', '10000,5', 1000050])
})
