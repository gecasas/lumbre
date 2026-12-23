import { describe, expect, it } from 'vitest'
import { adivinarClase, colocar, comparar, estirar, eventoDeLinea, eventoDePendiente, faltan, fin, mover, problemaEvento, proximos, semanasDelMes } from './agenda'
import type { Evento } from './tipos'

const HOY = '2026-12-23'
const e = (id: number, fecha: string, hora: string | null = null, minutos: number | null = hora ? 60 : null): Evento => ({ id, titulo: `E${id}`, clase: 'evento', fecha, hora, minutos, nota: '' })
const ids = (l: readonly Evento[]) => l.map((x) => x.id)

describe('la vista de mes', () => {
  it('va de lunes a domingo y cubre el mes entero', () => {
    const d = semanasDelMes('2026-12-23')
    expect([d.length, d[0], d.at(-1)]).toEqual([35, '2026-11-30', '2027-01-03'])
    // Febrero de 2027 empieza en lunes y acaba en domingo: justo cuatro semanas.
    expect(semanasDelMes('2027-02-01')).toHaveLength(28)
    expect(semanasDelMes('2026-08-01')).toHaveLength(42)
  })
})

describe('por delante', () => {
  it('ordena por día y hora, con lo de todo el día primero', () => {
    expect(ids([e(1, '2026-12-24', '09:00'), e(2, '2026-12-24'), e(3, HOY, '20:00')].sort(comparar))).toEqual([3, 2, 1])
  })
  it('lo de hoy sale hasta que acaba', () => {
    const lista = [e(1, '2026-12-22'), e(2, HOY, '10:00'), e(3, HOY, '11:30'), e(4, HOY), e(5, '2027-01-02'), e(6, '2026-12-22', '23:00', 14 * 60)]
    expect(ids(proximos(lista, HOY, '11:45', 9))).toEqual([6, 4, 3, 5])
    expect(ids(proximos(lista, HOY, '11:00', 9))).not.toContain(2)
    expect(proximos(lista, HOY, '11:45', 2)).toHaveLength(2)
  })
  it('cuenta los días que faltan', () => expect([faltan(e(1, HOY), HOY), faltan(e(1, '2027-01-01'), HOY)]).toEqual([0, 9]))
})

describe('mover y estirar', () => {
  it('a otro día conserva la hora; en la semana va a cuartos', () => {
    expect(mover(e(1, HOY, '10:00', 90), '2026-12-31')).toMatchObject({ fecha: '2026-12-31', hora: '10:00', minutos: 90 })
    expect(mover(e(1, HOY, '10:00', 90), HOY, 637)).toMatchObject({ hora: '10:30', minutos: 90 })
    expect(mover(e(1, HOY), HOY, 600)).toMatchObject({ hora: '10:00', minutos: 60 })
    expect(mover(e(1, HOY, '10:00'), HOY, null)).toMatchObject({ hora: null, minutos: null })
    expect([mover(e(1, HOY), HOY, 5000).hora, mover(e(1, HOY), HOY, -30).hora]).toEqual(['23:45', '00:00'])
  })
  it('no baja de un cuarto de hora ni pasa de un día', () => {
    expect([1, 52, 9999].map((m) => estirar(e(1, HOY, '10:00'), m).minutos)).toEqual([15, 45, 1440])
    expect(estirar(e(1, HOY), 60).minutos).toBeNull()
  })
  it('puede acabar al día siguiente, también en fin de año', () => {
    expect(fin(e(1, '2026-12-31', '23:30', 120))).toEqual({ fecha: '2027-01-01', hora: '01:30' })
    expect(fin(e(1, HOY, '23:00', 60))).toEqual({ fecha: '2026-12-24', hora: '00:00' })
  })
})

describe('la vista de semana', () => {
  const ver = (l: Evento[]) => colocar(l, HOY).map((c) => [c.evento.id, c.columna, c.columnas])
  it('los que coinciden se reparten el ancho, y los demás lo ocupan entero', () => {
    expect(ver([e(1, HOY, '10:00'), e(2, HOY, '10:30'), e(3, HOY, '11:00'), e(4, HOY, '15:00')])).toEqual([[1, 0, 2], [2, 1, 2], [3, 0, 2], [4, 0, 1]])
  })
  it('uno detrás de otro no coinciden', () => expect(ver([e(1, HOY, '10:00'), e(2, HOY, '11:00')])).toEqual([[1, 0, 1], [2, 0, 1]]))
  it('lo que cruza la medianoche se ve en los dos días', () => {
    const noche = e(1, '2026-12-22', '23:00', 120)
    expect(colocar([noche], '2026-12-22')[0]).toMatchObject({ desde: 1380, hasta: 1440 })
    expect(colocar([noche], HOY)[0]).toMatchObject({ desde: 0, hasta: 60 })
    expect(colocar([noche, e(2, HOY)], '2026-12-24')).toEqual([])
  })
})

describe('texto rápido', () => {
  it('saca día, hora y clase', () => {
    expect(eventoDeLinea('Dentista jue 16:30', HOY, HOY)).toEqual({ titulo: 'Dentista', clase: 'cita', fecha: '2026-12-24', hora: '16:30', minutos: 60, nota: '' })
    expect(eventoDeLinea('Examen de Redes 18/1', HOY, HOY)).toMatchObject({ titulo: 'Examen de Redes', clase: 'examen', fecha: '2027-01-18', hora: null, minutos: null })
    expect(eventoDeLinea('Cena', HOY, '2026-12-31')).toMatchObject({ fecha: '2026-12-31', clase: 'evento' })
  })
  it('no confunde palabras parecidas', () => expect(['Citar fuentes', 'Examinar el coche', 'Entregar la práctica'].map(adivinarClase)).toEqual(['evento', 'evento', 'entrega']))
  it('un pendiente con fecha pasa entero; sin fecha o ya hecho, no', () => {
    const p = { id: 1, texto: 'Dentista', fecha: '2026-12-30', hora: '16:30', hecho: null }
    expect(eventoDePendiente(p)).toMatchObject({ titulo: 'Dentista', fecha: '2026-12-30', hora: '16:30', minutos: 60 })
    expect([eventoDePendiente({ ...p, fecha: null, hora: null }), eventoDePendiente({ ...p, hecho: HOY })]).toEqual([null, null])
  })
})

it('dice qué falta para guardar', () => {
  const bien = e(1, HOY, '10:00')
  expect(problemaEvento(bien)).toBeNull()
  for (const mal of [{ titulo: ' ' }, { fecha: '' }, { hora: '25:00' }, { minutos: null }, { minutos: 2 }, { minutos: 1500 }]) expect(problemaEvento({ ...bien, ...mal }), JSON.stringify(mal)).not.toBeNull()
})
