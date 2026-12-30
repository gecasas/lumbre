import { describe, expect, it } from 'vitest'
import { adivinarClase, agarre, cambiarHoras, amontonar, colocar, comparar, cuentaAtras, estirar, estirarHasta, eventoDeLinea, eventoDePendiente, faltan, fin, hueco, leerHora, minutosEntre, mover, pasadas, pausaEn, primeraHora, problemaEvento, proximos, recolocar, semanasDelMes, soltar } from './agenda'
import type { Evento } from './tipos'
import type { Horas } from './agenda'

const HOY = '2026-12-23'
const e = (id: number, fecha: string, hora: string | null = null, minutos: number | null = hora ? 60 : null): Evento => ({ id, titulo: `E${id}`, clase: 'evento', fecha, hora, minutos, nota: '', tarea: null })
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
    expect(eventoDeLinea('Dentista jue 16:30', HOY, HOY)).toEqual({ titulo: 'Dentista', clase: 'cita', fecha: '2026-12-24', hora: '16:30', minutos: 60, nota: '', tarea: null })
    expect(eventoDeLinea('Examen de Redes 18/1', HOY, HOY)).toMatchObject({ titulo: 'Examen de Redes', clase: 'examen', fecha: '2027-01-18', hora: null, minutos: null })
    expect(eventoDeLinea('Cena', HOY, '2026-12-31')).toMatchObject({ fecha: '2026-12-31', clase: 'evento' })
  })
  it('no confunde palabras parecidas', () => expect(['Citar fuentes', 'Examinar el coche', 'Entregar la práctica'].map(adivinarClase)).toEqual(['evento', 'evento', 'entrega']))
  it('un pendiente con fecha pasa entero; sin fecha o ya hecho, no', () => {
    const p = { id: 1, texto: 'Dentista', fecha: '2026-12-30', hora: '16:30', hecho: null }
    expect(eventoDePendiente(p)).toMatchObject({ titulo: 'Dentista', fecha: '2026-12-30', hora: '16:30', minutos: 60, tarea: 'pendiente' })
    expect([eventoDePendiente({ ...p, fecha: null, hora: null }), eventoDePendiente({ ...p, hecho: HOY })]).toEqual([null, null])
  })
})

it('dice qué falta para guardar', () => {
  const bien = e(1, HOY, '10:00')
  expect(problemaEvento(bien)).toBeNull()
  for (const mal of [{ titulo: ' ' }, { fecha: '' }, { hora: '25:00' }, { minutos: null }, { minutos: 2 }, { minutos: 1500 }]) expect(problemaEvento({ ...bien, ...mal }), JSON.stringify(mal)).not.toBeNull()
})

describe('arrastrar en la semana', () => {
  const noche = e(1, HOY, '23:00', 120)
  it('no salta al agarrarlo por el medio', () => {
    const x = e(1, HOY, '10:00', 90)
    const a = agarre(x, HOY, 645)
    expect(a).toBe(45)
    expect(soltar(x, '2026-12-24', 825, a)).toMatchObject({ fecha: '2026-12-24', hora: '13:00', minutos: 90 })
    expect(soltar(x, HOY, 645, a)).toEqual(x)
  })
  it('agarrado por la parte que cae en el día siguiente, sigue siendo el mismo evento', () => {
    const a = agarre(noche, '2026-12-24', 30)
    expect(a).toBe(90)
    expect(soltar(noche, '2026-12-24', 30, a)).toEqual(noche)
    expect(soltar(noche, '2026-12-24', 60, a)).toMatchObject({ fecha: HOY, hora: '23:30' })
  })
  it('se estira también pasada la medianoche', () => {
    expect(estirarHasta(noche, '2026-12-24', 180).minutos).toBe(240)
    expect(estirarHasta(e(1, HOY, '10:00'), HOY, 540).minutos).toBe(15)
  })
  it('un hueco se marca hacia abajo o hacia arriba; un clic es una hora', () => {
    expect([hueco(HOY, 600, 700), hueco(HOY, 700, 600)].map((h) => [h.hora, h.minutos])).toEqual([['10:00', 105], ['10:00', 105]])
    expect([hueco(HOY, 620, null).hora, hueco(HOY, 1439, null).hora]).toEqual(['10:00', '23:30'])
    expect(problemaEvento({ ...hueco(HOY, 1440, 1440), titulo: 'x' })).toBeNull()
  })
  it('la semana empieza antes si hay algo temprano', () => {
    expect([primeraHora([e(1, HOY, '10:00')], [HOY]), primeraHora([e(1, HOY, '06:45')], [HOY]), primeraHora([noche], ['2026-12-24'])]).toEqual([8, 6, 0])
  })
})

it('lee horas escritas de varias formas', () => {
  expect(['16:30', '16.30', '1630', '9', '930', ' 9h ', '9h30'].map(leerHora)).toEqual(['16:30', '16:30', '16:30', '09:00', '09:30', '09:00', '09:30'])
  expect(['', '24:00', '12:60', 'tarde', '12345'].map(leerHora)).toEqual([null, null, null, null, null])
  expect([minutosEntre('10:00', '11:30'), minutosEntre('23:00', '01:00'), minutosEntre('10:00', '10:00')]).toEqual([90, 120, 1440])
})

it('la cuenta atrás va de días a minutos', () => {
  const ver = (x: Evento) => { const c = cuentaAtras(x, HOY, '10:40'); return `${c.numero ?? ''} ${c.texto}`.trim() }
  expect([e(1, '2027-01-02'), e(1, '2026-12-24', '09:00'), e(1, HOY), e(1, HOY, '14:00'), e(1, HOY, '11:00'), e(1, HOY, '10:00'), e(1, '2026-12-22', '23:00', 900)].map(ver)).toEqual(['10 días', 'Mañana', 'Hoy', '3 h', '20 min', 'Ahora', 'Ahora'])
})

it('una pausa sin fin se pinta hasta hoy; con fin, entera', () => {
  const p = (hasta: string | null) => [{ id: 1, desde: '2026-12-20', hasta, motivo: 'viaje' as const, nota: '' }]
  expect([pausaEn(p(null), HOY, HOY), pausaEn(p(null), '2026-12-24', HOY), pausaEn(p('2026-12-30'), '2026-12-29', HOY)].map(Boolean)).toEqual([true, false, true])
})

it('se te pasó: solo lo de Cuando pueda, de otro día, acabado y sin hacer', () => {
  const t = (id: number, fecha: string, hora: string | null = null, tarea: Evento['tarea'] = 'pendiente', minutos = 60): Evento => ({ ...e(id, fecha, hora, hora ? minutos : null), tarea })
  const lista = [
    t(1, '2026-12-20'), t(2, '2026-12-22', '10:00'), // Estas dos, y primero la última.
    t(3, '2026-12-20', null, null), t(4, '2026-12-20', null, 'hecha'), // Un evento normal y algo ya hecho.
    t(5, HOY), t(6, HOY, '08:00'), t(7, '2026-12-24'), // Hoy todavía no se ha pasado.
    t(8, '2026-12-22', '23:00', 'pendiente', 180), // Empezó anoche y acaba a las 2.
  ]
  expect(pasadas(lista, HOY, '01:00').map((x) => x.id)).toEqual([2, 1])
  expect(pasadas(lista, HOY, '02:00').map((x) => x.id)).toEqual([8, 2, 1])
})

it('al traer a hoy algo cuya hora ya pasó, queda para todo el día y se ve', () => {
  const viejo = e(1, '2026-12-20', '10:00')
  expect(recolocar(viejo, HOY, HOY, '12:00')).toMatchObject({ fecha: HOY, hora: null, minutos: null })
  expect(recolocar(viejo, HOY, HOY, '09:00')).toMatchObject({ fecha: HOY, hora: '10:00', minutos: 60 })
  expect(recolocar(viejo, '2026-12-24', HOY, '12:00')).toMatchObject({ fecha: '2026-12-24', hora: '10:00' })
  expect(proximos([recolocar(viejo, HOY, HOY, '12:00')], HOY, '12:00', 5)).toHaveLength(1)
})

describe('las horas del formulario', () => {
  const escribir = (h: Horas, campo: 'desde' | 'hasta', texto: string) =>
    ['', ...Array.from(texto, (_, i) => texto.slice(0, i + 1))].reduce((a, t) => cambiarHoras(a, campo, t), h)
  const una = { desde: '10:00', hasta: '11:00', minutos: 60 }
  it('borrar y reescribir el principio, letra a letra, no cambia lo que dura', () => {
    expect(escribir(una, 'desde', '16:30')).toEqual({ desde: '16:30', hasta: '17:30', minutos: 60 })
    expect(escribir({ desde: '22:00', hasta: '01:00', minutos: 180 }, 'desde', '9')).toEqual({ desde: '9', hasta: '12:00', minutos: 180 })
  })
  it('cambiar el final cambia la duración, y el principio la conserva', () => {
    const larga = escribir(una, 'hasta', '12:15')
    expect(larga.minutos).toBe(135)
    expect(escribir(larga, 'desde', '08:00').hasta).toBe('10:15')
  })
})

describe('muchos a la vez', () => {
  const uno = (id: number, hora: string, minutos = 60): Evento => ({ id, titulo: `E${id}`, clase: 'evento', fecha: '2026-12-23', hora, minutos, nota: '', tarea: null })
  const ver = (lista: Evento[], fijo?: number) => amontonar(colocar(lista, '2026-12-23'), 2, fijo)
  it('hasta dos se quedan como están', () => {
    const lista = [uno(1, '10:00'), uno(2, '10:30'), uno(3, '15:00')]
    expect(ver(lista)).toEqual({ sueltos: colocar(lista, '2026-12-23'), montones: [] })
  })
  it('los demás se cuentan juntos y no se pierde ninguno', () => {
    const { sueltos, montones } = ver([1, 2, 3, 4, 5].map((n) => uno(n, '10:00', n * 15)).concat(uno(6, '16:00')))
    expect(sueltos).toHaveLength(3)
    expect(sueltos.at(-1)).toMatchObject({ columnas: 1 })
    expect(montones).toEqual([{ desde: 600, hasta: 645, cuantos: 3 }])
  })
  it('el que se arrastra se ve siempre', () => {
    const lista = [1, 2, 3, 4].map((n) => uno(n, '10:00'))
    expect(ver(lista, 4).sueltos.map((c) => c.evento.id)).toContain(4)
    expect(ver(lista, 4).montones[0]!.cuantos).toBe(1)
  })
})
