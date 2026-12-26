import { describe, expect, it } from 'vitest'
import { TODOS_LOS_DIAS, UNO, type Config, type Habito, type Pausa, type TipoHabito } from '../habitos/tipos'
import { sumarDias, type Fecha } from '../reloj/fechas'
import { claveEje } from './bloques'
import { calcularRueda, todosLosEjes } from './rueda'
import type { Animo, Nivel } from './tipos'

// Miércoles.
const HOY = '2026-12-23'
const hace = (n: number) => sumarDias(HOY, -n)
/** De hace `desde` días a hace `hasta`, los dos incluidos. */
const dias = (desde: number, hasta: number): Fecha[] => Array.from({ length: desde - hasta + 1 }, (_, i) => hace(desde - i))

function habito(hechos: readonly Fecha[], config: Partial<Config> = {}, tipo: TipoHabito = 'si_no', valor = UNO): Habito {
  return {
    id: 1, orden: 1, sitio: null, nombre: 'Leer', tipo, color: 'coral', unidad: '', paso: UNO, enRueda: true, enTarjeta: false,
    configs: [{ desde: hace(60), activo: true, dias: TODOS_LOS_DIAS, margen: 0, meta: UNO, ...config }],
    registros: new Map(hechos.map((f) => [f, valor])), noHechos: new Set(),
  }
}
const pausa = (desde: Fecha, hasta: Fecha | null): Pausa => ({ id: 1, desde, hasta, motivo: 'viaje', nota: '' })
const vacio = { pausas: [], animos: new Map<Fecha, Animo>(), ajustes: new Map<string, string>() }
const valor = (h: Habito, pausas: Pausa[] = []) => todosLosEjes({ ...vacio, habitos: [h], pausas }, HOY)[0]!.valor
const animos = (niveles: [Fecha, Nivel | null][]) => new Map(niveles.map(([fecha, animo]) => [fecha, { fecha, animo, energia: null, nota: '' }]))

describe('un hábito en la rueda', () => {
  it('mira los últimos 30 días, y hoy no cuenta en contra hasta que acaba', () => {
    expect(valor(habito(dias(29, 1)))).toBe(1)
    expect(valor(habito(dias(29, 0)))).toBe(1)
    // Lo de hace 30 días o más ya no cuenta.
    expect(valor(habito(dias(60, 30)))).toBe(0)
    expect(valor(habito(dias(10, 1)))).toBeCloseTo(10 / 29)
  })
  it('en pausa entra solo lo hecho: lo demás no cuenta ni baja la nota', () => {
    const p = [pausa(hace(20), hace(11))]
    expect(valor(habito([...dias(29, 21), ...dias(10, 1)]), p)).toBe(1)
    expect(valor(habito(dias(29, 21)), p)).toBeCloseTo(9 / 19)
    // Tres de los diez días de la pausa, hechos: suman y cuentan; los otros siete, no.
    expect(valor(habito([...dias(29, 21), ...dias(20, 18)]), p)).toBeCloseTo(12 / 22)
    // Un contador a medias en pausa es no hecho: fuera de ella bajaría la nota.
    const agua = habito([...dias(29, 21), ...dias(10, 1)], { meta: 800 }, 'contador', 800)
    const medio = { ...agua, registros: new Map([...agua.registros, [hace(15), 400] as const]) }
    expect(valor(medio, p)).toBe(1)
    expect(valor(medio)).toBeLessThan(1)
  })
  it('no cuenta los días anteriores a su inicio', () => {
    expect(valor(habito(dias(10, 1), { desde: hace(10) }))).toBe(1)
  })
  it('solo cuentan los días que tocan, y uno libre compensa', () => {
    // Los lunes de los últimos 30 días son cuatro: el 23 de noviembre ya queda fuera.
    const lunes = [hace(30), hace(23), hace(16), hace(9), hace(2)]
    expect(valor(habito(lunes, { dias: 1 }))).toBe(1)
    expect(valor(habito(lunes.slice(0, 4), { dias: 1 }))).toBeCloseTo(3 / 4)
    expect(valor(habito([...lunes.slice(0, 4), hace(1)], { dias: 1 }))).toBe(1)
  })
  it('un contador a medias suma su parte', () => {
    expect(valor(habito(dias(29, 1), { meta: 800 }, 'contador', 400))).toBeCloseTo(0.5)
    expect(valor(habito(dias(29, 1), { meta: 800 }, 'contador', 1600))).toBe(1)
  })
  it('«dejar algo» baja con cada recaída', () => {
    const [eje] = todosLosEjes({ ...vacio, habitos: [habito([hace(3), hace(9), hace(15)], {}, 'dejar')] }, HOY)
    expect(eje).toMatchObject({ nombre: 'Sin leer', valor: 27 / 30 })
  })
  it('con menos de una semana, o de tres días que tocaban, no da nota', () => {
    expect(valor(habito(dias(6, 1), { desde: hace(6) }))).toBeNull()
    expect(valor(habito(dias(7, 1), { desde: hace(7) }))).toBe(1)
    // Solo los lunes y empezó hace 15 días: dos lunes no dicen nada.
    expect(valor(habito([], { desde: hace(15), dias: 1 }))).toBeNull()
    // Un mes entero en pausa tampoco.
    expect(valor(habito([]), [pausa(hace(40), null)])).toBeNull()
    // Salvo que se haya seguido haciendo.
    expect(valor(habito(dias(29, 0)), [pausa(hace(40), null)])).toBe(1)
  })
})

describe('ánimo y energía', () => {
  const eje = (a: Map<Fecha, Animo>, pausas: Pausa[] = []) => todosLosEjes({ ...vacio, habitos: [], animos: a, pausas }, HOY)[0]!
  it('es la media, con el 1 en cero y el 5 en todo', () => {
    expect(eje(animos(dias(9, 0).map((f) => [f, 1]))).valor).toBe(0)
    expect(eje(animos(dias(9, 0).map((f) => [f, 5]))).valor).toBe(1)
    expect(eje(animos(dias(9, 0).map((f, i) => [f, i % 2 ? 2 : 4]))).valor).toBeCloseTo(0.5)
  })
  it('sin una semana anotada no da nota, y las pausas no cuentan', () => {
    const a = animos(dias(8, 0).map((f) => [f, 4]))
    expect(eje(a)).toMatchObject({ dias: 9, valor: 0.75 })
    expect(eje(a, [pausa(hace(2), null)])).toMatchObject({ dias: 6, valor: null })
  })
})

describe('la rueda entera', () => {
  const a = { ...habito(dias(29, 1)), id: 1 }
  const b = { ...habito(dias(15, 1)), id: 2 }
  const nuevo = { ...habito([], { desde: HOY }), id: 3 }
  const fuera = { ...habito(dias(29, 1)), id: 4, enRueda: false }
  const archivado = { ...habito(dias(29, 1), { activo: false }), id: 5 }
  const ids = (l: { id: string }[]) => l.map((e) => e.id)

  it('ordena de mejor a peor y separa lo que aún no se sabe', () => {
    const r = calcularRueda({ ...vacio, habitos: [b, nuevo, a, fuera, archivado] }, HOY)
    expect([ids(r.conDatos), ids(r.pocosDatos), ids(r.quitados)]).toEqual([['habito.1', 'habito.2'], ['habito.3'], ['habito.4']])
  })
  it('un eje quitado no está, pero se puede recuperar', () => {
    const r = calcularRueda({ ...vacio, habitos: [a, b, fuera], ajustes: new Map([[claveEje('animo'), 'no']]) }, HOY)
    expect([ids(r.conDatos), ids(r.quitados)]).toEqual([['habito.1', 'habito.2'], ['habito.4', 'animo']])
  })
  it('Dinero no aparece mientras no haya datos suyos', () => {
    expect(ids(todosLosEjes({ ...vacio, habitos: [] }, HOY))).toEqual(['animo', 'energia'])
    expect(calcularRueda({ ...vacio, habitos: [], dinero: { valor: 0.4, dias: 30 } }, HOY).conDatos).toMatchObject([{ id: 'dinero', valor: 0.4 }])
    // Con tres días de cuentas todavía no se puede juzgar.
    expect(calcularRueda({ ...vacio, habitos: [], dinero: { valor: 0.4, dias: 3 } }, HOY)).toMatchObject({ conDatos: [], pocosDatos: [{ id: 'dinero' }] })
  })
})
