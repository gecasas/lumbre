import { describe, expect, it } from 'vitest'
import { alDia, irA } from '../reloj/diaVisto'
import { cambiarConfig, rachaPrevia } from './cambios'
import { pausasDe, terminarPausas, unirPausas } from './pausas'
import { evaluar } from './racha'
import { TODOS_LOS_DIAS, type Config, type Historial, type Pausa } from './tipos'

const HOY = '2026-12-23' // miércoles
const base: Config = { desde: '2026-12-01', activo: true, dias: 0b0011111, margen: 1, meta: 800 }
const pausa = (id: number, desde: string, hasta: string | null): Pausa => ({ id, desde, hasta, motivo: 'otro', nota: '' })

describe('«Ya llevaba esta racha»', () => {
  it('marca con la meta los días que tocaban, desde el inicio hasta ayer', () => {
    const r = rachaPrevia('contador', base, [], HOY)!
    expect(r).toMatchObject({ desde: '2026-12-01', hasta: '2026-12-22', racha: 16, enPausa: 0 })
    expect(r.registros).toHaveLength(16)
    expect(r.registros[0]).toEqual(['2026-12-01', 800])
    expect(r.registros.at(-1)).toEqual(['2026-12-22', 800])
    expect(r.registros.some(([f]) => f === '2026-12-05' || f === '2026-12-06')).toBe(false)
  })
  it('la racha anunciada es la que queda al crearlo', () => {
    const r = rachaPrevia('si_no', base, [], HOY)!
    expect(evaluar({ tipo: 'si_no', configs: [base], registros: new Map(r.registros) }, [], HOY, HOY).racha).toBe(r.racha)
  })
  it('no marca los días en pausa y dice cuántos son', () => {
    const r = rachaPrevia('si_no', base, [pausa(1, '2026-12-07', '2026-12-13')], HOY)!
    expect(r).toMatchObject({ racha: 11, enPausa: 7 })
    expect(r.registros).toHaveLength(11)
  })
  it('no se ofrece en «dejar algo» ni si empieza hoy o después', () => {
    expect(rachaPrevia('dejar', base, [], HOY)).toBeNull()
    expect(rachaPrevia('si_no', { ...base, desde: HOY }, [], HOY)).toBeNull()
    expect(rachaPrevia('si_no', { ...base, desde: '2027-01-01' }, [], HOY)).toBeNull()
  })
})

describe('cambiar la configuración', () => {
  const h: Historial = { tipo: 'si_no', configs: [base], registros: new Map() }
  it('vale desde hoy', () => expect(cambiarConfig(h, { margen: 2 }, HOY)).toEqual({ ...base, margen: 2, desde: HOY }))
  it('sin cambios no crea nada', () => expect(cambiarConfig(h, { margen: 1 }, HOY)).toBeNull())
  it('si aún no ha empezado, corrige la primera', () =>
    expect(cambiarConfig({ ...h, configs: [{ ...base, desde: '2027-01-01' }] }, { dias: TODOS_LOS_DIAS }, HOY)!.desde).toBe('2027-01-01'))
})

describe('pausas', () => {
  it('une las solapadas y deja aparte las demás', () => {
    const dia = (n: number) => 20454 + n // 2026-01-01
    expect(unirPausas([pausa(1, '2026-01-20', null), pausa(2, '2026-01-01', '2026-01-05'), pausa(3, '2026-01-04', '2026-01-08'), pausa(4, '2026-01-02', '2026-01-03')]))
      .toEqual([[dia(0), dia(7)], [dia(19), Infinity]])
  })
  it('una abierta cubre cualquier día desde que empieza', () => {
    const p = [pausa(1, HOY, null)]
    expect([pausasDe(p, '2026-12-22').length, pausasDe(p, HOY).length, pausasDe(p, '2030-01-01').length]).toEqual([0, 1, 1])
  })
  it('terminarla la cierra ayer: hoy ya cuenta', () => {
    expect(terminarPausas([pausa(1, '2026-12-20', null)], HOY)).toEqual({ guardar: [pausa(1, '2026-12-20', '2026-12-22')], borrar: [] })
  })
  it('termina a la vez las solapadas, borra la que empezaba hoy y no toca las demás', () => {
    const pausas = [pausa(1, '2026-12-20', null), pausa(2, HOY, '2026-12-30'), pausa(3, '2026-11-01', '2026-11-02'), pausa(4, '2027-01-01', null)]
    const { guardar, borrar } = terminarPausas(pausas, HOY)
    expect([guardar.map((p) => p.id), borrar]).toEqual([[1], [2]])
  })
})

describe('medianoche con la app abierta', () => {
  const AYER = '2026-12-22'
  it('viendo hoy, pasa al día nuevo', () => expect(alDia(irA(AYER, AYER), HOY, false)).toEqual({ dia: HOY, sigueAHoy: true }))
  it('viendo otro día, se queda, aunque sea el que pasa a ser hoy', () => {
    expect(alDia(irA('2026-12-10', AYER), HOY, false).dia).toBe('2026-12-10')
  })
  it('si el día que se miraba pasa a ser hoy, desde entonces sigue a hoy', () => {
    expect(alDia(irA(HOY, AYER), HOY, false)).toEqual({ dia: HOY, sigueAHoy: true })
  })
  it('con un formulario a medias espera, y pasa al cerrarlo', () => {
    const esperando = alDia(irA(AYER, AYER), HOY, true)
    expect(esperando.dia).toBe(AYER)
    expect(alDia(esperando, HOY, false).dia).toBe(HOY)
  })
})
