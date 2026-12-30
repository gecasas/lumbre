import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { adivinarClase } from '../calendario/agenda'
import { leerEuros, mostrarEuros, paraEditarEuros } from '../dinero/euros'
import { leerCantidad, mostrar, paraEditar } from '../habitos/cantidades'
import { leerLinea, paraEditarLinea } from '../hoy/pendientes'
import { leerPrecio, leerValor, mostrarNota, mostrarValor, paraEditarValor } from '../listas/campos'
import { cuando, diaYMes, relativo } from '../reloj/textos'
import { direccionBusqueda, leerCiudad } from '../tiempo/ciudad'
import { sitioDe } from '../fechas/fiestas'
import { idioma, ponerIdioma } from './index'

beforeEach(() => ponerIdioma('en'))
afterEach(() => ponerIdioma('es'))

// Miércoles 23 de diciembre de 2026, como en los tests en español.
const HOY = '2026-12-23'
const leer = (t: string) => {
  const { texto, fecha, hora } = leerLinea(t, HOY)
  return [texto, fecha, hora]
}

describe('lo escrito deprisa, en inglés', () => {
  it.each([
    ['Dentist Thu 16:30', 'Dentist', '2026-12-24', '16:30'],
    ['Dentist on Thursday at 9', 'Dentist', '2026-12-24', '09:00'],
    ['Friday 6.15pm dinner with Ana', 'dinner with Ana', '2026-12-25', '18:15'],
    ['Dinner Fri 8 pm', 'Dinner', '2026-12-25', '20:00'],
    ['Train tomorrow 12:05 a.m.', 'Train', '2026-12-24', '00:05'],
    ['Lunch tomorrow at 12pm', 'Lunch', '2026-12-24', '12:00'],
    ['Hand in essay by 15/1', 'Hand in essay', '2027-01-15', null],
    ['Hand in essay on 15/01/2027', 'Hand in essay', '2027-01-15', null],
    // Primero el día, como en el Reino Unido.
    ['Rent 1/2', 'Rent', '2027-02-01', null],
    ['Presents, 5 January', 'Presents', '2027-01-05', null],
    ['Presents Jan 5', 'Presents', '2027-01-05', null],
    ['Term starts on the 1st of September 2027', 'Term starts', '2027-09-01', null],
    ['Term starts September 1st, 2027 at 9:30', 'Term starts', '2027-09-01', '09:30'],
    ['Insurance 31 Dec', 'Insurance', '2026-12-31', null],
    ['Call the bank tomorrow', 'Call the bank', '2026-12-24', null],
    ['Tomorrow 8:05 bus', 'bus', '2026-12-24', '08:05'],
    ['Buy bread today', 'Buy bread', HOY, null],
    ['The day after tomorrow, MOT', 'MOT', '2026-12-25', null],
    ['Pay the rent on the 1st', 'Pay the rent', '2027-01-01', null],
    ['Party on Sat', 'Party', '2026-12-26', null],
    ['Party Sun 17:00', 'Party', '2026-12-27', '17:00'],
    ['Party next Saturday', 'Party', '2026-12-26', null],
    ['2027-03-02 flight', 'flight', '2027-03-02', null],
    ['Leap year 29/2', 'Leap year', '2028-02-29', null],
  ])('%s', (linea, texto, fecha, hora) => expect(leer(linea)).toEqual([texto, fecha, hora]))

  it.each([
    'Buy sun cream', 'Sat nav update', 'March on with the project', 'She may come', 'Paint the 5th floor', 'Meet at 16:30', 'Read 1984', 'Watch it 24/7',
    'Second-hand monitor, 27 inches', 'Decide on the colour', 'Call mum in the morning', 'Llamar mañana', 'Dentista jue 16:30',
  ])('no inventa: %s', (linea) => expect(leer(linea)).toEqual([linea, null, null]))

  it('editar sin tocar nada deja lo mismo', () => {
    for (const linea of ['Dentist Thu 4:30pm', 'Book a haircut', 'MOT 29/2', 'Call the 3rd floor tomorrow at 9']) {
      const p = leerLinea(linea, HOY)
      expect(leerLinea(paraEditarLinea(p), HOY)).toEqual(p)
    }
  })
  it('la clase del evento sale de lo escrito', () => {
    expect(['Maths exam', 'Driving test', 'Blood test', 'Dentist', 'Essay deadline', 'Test the printer', 'Undue stress'].map(adivinarClase))
      .toEqual(['examen', 'examen', 'cita', 'cita', 'entrega', 'evento', 'evento'])
  })
})

describe('números y dinero en inglés, con coma o con punto', () => {
  it('euros', () => {
    expect([mostrarEuros(123450), mostrarEuros(-500), paraEditarEuros(123450)]).toEqual(['€1,234.50', '-€5.00', '1234.50'])
    expect(['12.50', '12,50', '12.5', '€1,234.56', '1,234', '1234'].map(leerEuros)).toEqual([1250, 1250, 1250, 123456, 123400, 123400])
    // «1.234» podría ser mil o uno y pico: se avisa en vez de adivinar, como «1,234» en español.
    expect(['1.234', '1.234,56', '0', 'x'].map(leerEuros)).toEqual([null, null, null, null])
    for (let c = 1; c < 3000; c++) expect(leerEuros(paraEditarEuros(c))).toBe(c)
    expect(['0.00', '0,00', '7,5'].map(leerPrecio)).toEqual([0, 0, 750])
  })
  it('cantidades de los hábitos', () => {
    expect([mostrar(750), mostrar(1000050), paraEditar(1000050)]).toEqual(['7.5', '10,000.5', '10000.5'])
    expect(['7.5', '7,5', '10,000', '10,000.5', '1.234'].map(leerCantidad)).toEqual([750, 750, 1000000, 1000050, null])
  })
  it('campos de las listas', () => {
    expect(['1,234.5', '12,5', '12.5', '-3'].map((t) => leerValor('numero', t))).toEqual(['1234.5', '12.5', '12.5', '-3'])
    expect([mostrarValor('numero', '1234.5', String), paraEditarValor('numero', '12.5'), mostrarNota(87, 'diez'), mostrarNota(90, 'estrellas')]).toEqual(['1,234.5', '12.5', '8.7', '4.5'])
  })
  it('lo guardado es lo mismo se escriba en el idioma que se escriba', () => {
    const [euros, cantidad, valor] = [leerEuros('1,234.50'), leerCantidad('7.5'), leerValor('numero', '1,234.5')]
    ponerIdioma('es')
    expect([leerEuros('1.234,50'), leerCantidad('7,5'), leerValor('numero', '1.234,5')]).toEqual([euros, cantidad, valor])
  })
})

it('fechas británicas', () => {
  expect([diaYMes('2026-12-23'), relativo('2026-12-24', HOY), cuando('2026-12-24', '16:30', HOY)]).toEqual(['23 December', 'Tomorrow', 'Tomorrow, 16:30'])
})

it('las ciudades se buscan en el idioma de la app, y Málaga es Málaga en los dos', () => {
  expect(idioma).toBe('en')
  expect(new URL(direccionBusqueda('Seville')).searchParams.get('language')).toBe('en')
  expect(leerCiudad(undefined).detalle).toBe('Andalusia, Spain')
  expect(sitioDe(leerCiudad(undefined))).toEqual({ andalucia: true, malaga: true })
  ponerIdioma('es')
  expect(new URL(direccionBusqueda('Sevilla')).searchParams.get('language')).toBe('es')
  expect(leerCiudad(undefined).detalle).toBe('Andalucía, España')
})
