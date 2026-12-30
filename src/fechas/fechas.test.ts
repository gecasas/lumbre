import { expect, it } from 'vitest'
import { aFecha, aNumero, diaSemana, sumarDias } from '../reloj/fechas'
import { interpretarBusqueda, MALAGA } from '../tiempo/ciudad'
import { cumpleEn, diasEspeciales, escribirCumple, franjas, leerCumple, nombresDe, partible, problemaVacaciones, tocaPreguntar, type Vacaciones } from './especiales'
import { DIBUJOS_FECHA, LETRAS } from './dibujos'
import { feria, fiestasDe, pascua, sitioDe } from './fiestas'

const NINGUNO = { andalucia: false, malaga: false }
const EN_MALAGA = sitioDe(MALAGA)
const el = (ano: number, nombre: string, sitio = EN_MALAGA) => fiestasDe(ano, sitio).filter((f) => f.nombre.includes(nombre)).map((f) => f.fecha.slice(5))

it('la Pascua cae donde tiene que caer', () => {
  const conocidas = ['2000-04-23', '2008-03-23', '2011-04-24', '2016-03-27', '2019-04-21', '2020-04-12', '2021-04-04', '2022-04-17', '2023-04-09', '2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2028-04-16', '2029-04-01', '2030-04-21', '2038-04-25']
  expect(conocidas.map((f) => pascua(Number(f.slice(0, 4))))).toEqual(conocidas)
  // Siempre domingo y siempre entre el 22 de marzo y el 25 de abril.
  for (let ano = 1900; ano <= 2200; ano++) {
    const f = pascua(ano)
    expect(diaSemana(aNumero(f)), f).toBe(6)
    expect(f.slice(5) >= '03-22' && f.slice(5) <= '04-25', f).toBe(true)
  }
})

it('Semana Santa va de Ramos a Resurrección, también si cruza de mes', () => {
  expect(el(2026, 'Semana Santa')).toEqual(['03-29', '03-30', '03-31', '04-01', '04-02', '04-03', '04-04', '04-05'])
  expect([2024, 2025, 2026, 2027].map((a) => el(a, 'Viernes Santo')[0])).toEqual(['03-29', '04-18', '04-03', '03-26'])
})

it('las fijas están todas en su fecha, sin pasarlas a otro día', () => {
  const fijas = ['01-01', '01-06', '05-01', '06-24', '08-15', '10-12', '11-01', '12-06', '12-08', '12-24', '12-25', '12-31']
  // En 2026, Todos los Santos y la Constitución caen en domingo; en 2027, el Trabajo, en sábado.
  for (const ano of [2025, 2026, 2027, 2028]) expect(fiestasDe(ano, NINGUNO).filter((f) => !f.periodo).map((f) => f.fecha)).toEqual(fijas.map((f) => `${ano}-${f}`))
})

it('las andaluzas, solo en Andalucía, y las de Málaga, solo en Málaga', () => {
  const sevilla = sitioDe({ nombre: 'Sevilla', detalle: 'Andalucía, España' })
  expect(sevilla).toEqual({ andalucia: true, malaga: false })
  expect([NINGUNO, sevilla, EN_MALAGA].map((s) => [el(2026, 'Andalucía', s), el(2026, 'Málaga', s).length])).toEqual([[[], 0], [['02-28'], 0], [['02-28'], 9]])
  expect([el(2026, 'Corona'), el(2026, 'Victoria')]).toEqual([['08-19'], ['09-08']])
  // Un pueblo con la provincia en el detalle, y las otras Málagas del mundo.
  expect(sitioDe({ nombre: 'Ronda', detalle: 'Málaga, Andalucía, España' })).toEqual({ andalucia: true, malaga: false })
  for (const detalle of ['Santander, Colombia', 'Nuevo México, Estados Unidos', '']) expect(sitioDe({ nombre: 'Málaga', detalle })).toEqual(NINGUNO)
  // Tal como llega del buscador.
  const [buscada] = interpretarBusqueda({ results: [{ name: 'Málaga', latitude: 36.72, longitude: -4.42, admin1: 'Andalucía', country: 'España' }] })!
  expect(sitioDe(buscada!)).toEqual(EN_MALAGA)
})

it('la feria va de sábado a sábado con el 19 de agosto dentro, y solo asegura los años comprobados', () => {
  expect([2024, 2025, 2026].map((a) => feria(a).map((f) => f.slice(5)))).toEqual([['08-17', '08-24'], ['08-16', '08-23'], ['08-15', '08-22']])
  for (let ano = 2020; ano <= 2060; ano++) {
    const [a, b] = feria(ano)
    expect([diaSemana(aNumero(a)), diaSemana(aNumero(b)), aNumero(b) - aNumero(a)]).toEqual([5, 5, 7])
    expect(a <= `${ano}-08-19` && b >= `${ano}-08-19`, String(ano)).toBe(true)
  }
  const nombre = (ano: number) => fiestasDe(ano, EN_MALAGA).find((f) => f.nombre.startsWith('Feria'))!.nombre
  expect([nombre(2026), nombre(2027)]).toEqual(['Feria de Málaga', 'Feria de Málaga (fechas aproximadas)'])
})

it('el cumpleaños se guarda sin año, y el 29 de febrero se ve el 28 si ese año no lo hay', () => {
  expect(escribirCumple(5, 3)).toBe('03-05')
  expect(['03-05', '02-29', '02-30', '04-31', '13-01', '00-10', '05-00', '5-3', 'x', undefined].map(leerCumple)).toEqual(['03-05', '02-29', ...Array<null>(8).fill(null)])
  expect([2024, 2026, 2028, 2100, 2000].map((a) => cumpleEn('02-29', a))).toEqual(['2024-02-29', '2026-02-28', '2028-02-29', '2100-02-28', '2000-02-29'])
  expect(cumpleEn('02-28', 2024)).toBe('2024-02-28')
})

it('se pregunta una sola vez, y nunca a quien ya lo tiene puesto', () => {
  expect(tocaPreguntar(new Map())).toBe(true)
  expect(tocaPreguntar(new Map([['cumpleanos.preguntado', 'si']]))).toBe(false)
  expect(tocaPreguntar(new Map([['cumpleanos', '03-05']]))).toBe(false)
})

const vac = (id: number, nombre: string, desde: string, hasta: string): Vacaciones => ({ id, nombre, desde, hasta })

it('si coinciden varias, manda el cumpleaños y las demás se leen', () => {
  const dias = diasEspeciales('2026-08-01', '2026-08-31', { cumple: '08-19', vacaciones: [vac(1, 'Playa', '2026-08-18', '2026-08-20')], fiestas: EN_MALAGA })
  expect(dias.get('2026-08-19')!.dibujo).toBe('tarta')
  expect(nombresDe(dias.get('2026-08-19'))).toEqual(['Tu cumpleaños', 'Incorporación de Málaga a la Corona de Castilla', 'Feria de Málaga', 'Vacaciones: Playa'])
  // Sin cumpleaños, la de un día va delante de la feria. Y el 15, la Asunción.
  const sin = diasEspeciales('2026-08-01', '2026-08-31', { cumple: null, vacaciones: [], fiestas: EN_MALAGA })
  expect(['2026-08-19', '2026-08-15', '2026-08-16', '2026-08-23'].map((d) => sin.get(d)?.dibujo)).toEqual(['torre', 'lirio', 'farolillo', undefined])
})

it('ocultar las fiestas deja el cumpleaños y las vacaciones', () => {
  const dias = diasEspeciales('2026-12-01', '2027-01-31', { cumple: '01-06', vacaciones: [vac(1, 'Navidad', '2026-12-30', '2027-01-02')], fiestas: null })
  expect([...dias.keys()]).toEqual(['2027-01-06', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'])
  expect(dias.get('2026-12-31')).toMatchObject({ dibujo: null, marcas: [] })
})

it('la franja es continua dentro de cada semana y sabe dónde empieza y acaba de verdad', () => {
  // Del lunes 30 de noviembre al domingo 3 de enero: cinco semanas.
  const mes = Array.from({ length: 35 }, (_, i) => sumarDias('2026-11-30', i))
  const de = (v: Vacaciones[]) => franjas(mes, diasEspeciales(mes[0]!, mes.at(-1)!, { cumple: null, vacaciones: v, fiestas: null }))
    .map((f) => [f.vacaciones.nombre, f.fila, f.columna, f.largo, f.empieza, f.acaba])
  expect(de([vac(1, 'Navidad', '2026-12-24', '2027-01-07')])).toEqual([['Navidad', 3, 3, 4, true, false], ['Navidad', 4, 0, 7, false, false]])
  expect(de([vac(1, 'Un día', '2026-12-08', '2026-12-08')])).toEqual([['Un día', 1, 1, 1, true, true]])
  // Pegadas son dos franjas; si se pisan, sigue la primera y luego la otra.
  expect(de([vac(2, 'B', '2026-12-03', '2026-12-04'), vac(1, 'A', '2026-12-01', '2026-12-02')]).map((f) => f.slice(0, 4))).toEqual([['A', 0, 1, 2], ['B', 0, 3, 2]])
  expect(de([vac(1, 'A', '2026-12-01', '2026-12-03'), vac(2, 'B', '2026-12-02', '2026-12-05')]).map((f) => f.slice(0, 4))).toEqual([['A', 0, 1, 3], ['B', 0, 4, 2]])
  // Un mes que no empieza en lunes, como la rejilla de hábitos.
  const enero = Array.from({ length: 31 }, (_, i) => aFecha(aNumero('2027-01-01') + i))
  expect(franjas(enero, diasEspeciales('2027-01-01', '2027-01-31', { cumple: null, vacaciones: [vac(1, 'A', '2026-12-20', '2027-01-04')], fiestas: null })).map((f) => [f.fila, f.columna, f.largo])).toEqual([[0, 4, 3], [1, 0, 1]])
})

it('avisa de unas vacaciones mal puestas', () => {
  const de = (nombre: string, desde: string, hasta: string) => problemaVacaciones({ nombre, desde, hasta })
  expect(de('Playa', '2026-08-01', '2026-08-01')).toBeNull()
  for (const mal of [de(' ', '2026-08-01', '2026-08-02'), de('x', '', '2026-08-02'), de('x', '2026-08-01', ''), de('x', '2026-08-02', '2026-08-01'), de('x', '2026-08-02', '2028-08-01')]) expect(mal).toBeTruthy()
})

it('cada dibujo mide doce por doce y solo usa colores de la paleta', () => {
  for (const [id, { color, pixeles }] of Object.entries(DIBUJOS_FECHA)) {
    const filas = pixeles.trim().split('\n')
    expect([filas.length, ...new Set(filas.map((f) => f.length))], id).toEqual([12, 12])
    expect([...new Set(filas.join('').replaceAll('.', ''))].filter((l) => !(l in LETRAS)), id).toEqual([])
    expect(Object.values(LETRAS), id).toContain(`var(--h-${color})`)
  }
})

it('las palabras largas de las fiestas se parten por su sitio, y las cortas no', () => {
  const visto = ['Nochebuena', 'Navidad', 'Semana Santa: Domingo de Resurrección', 'Inmaculada Concepción', 'Constitution Day', 'Holy Wednesday', 'Incorporación de Málaga a la Corona de Castilla'].map((n) => partible(n).replace(/\u00AD/g, '-'))
  expect(visto).toEqual(['Noche-buena', 'Navidad', 'Semana Santa: Domingo de Resurrec-ción', 'Inmacu-lada Concep-ción', 'Constitu-tion Day', 'Holy Wednes-day', 'Incorpora-ción de Málaga a la Corona de Castilla'])
})
