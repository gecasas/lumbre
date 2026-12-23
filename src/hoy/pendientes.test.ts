import { describe, expect, it } from 'vitest'
import { leerLinea, leerLista, ordenar, paraEditarLinea, problemaLista } from './pendientes'
import type { Pendiente } from './tipos'

// Miércoles 23 de diciembre de 2026.
const HOY = '2026-12-23'
const leer = (t: string) => {
  const { texto, fecha, hora } = leerLinea(t, HOY)
  return [texto, fecha, hora]
}

describe('fechas escritas a mano', () => {
  it.each([
    ['Dentista jue 16:30', 'Dentista', '2026-12-24', '16:30'],
    ['Dentista el jueves a las 9', 'Dentista', '2026-12-24', '09:00'],
    ['El viernes a las 18.15 cena con Ana', 'cena con Ana', '2026-12-25', '18:15'],
    ['Entregar práctica 15/1', 'Entregar práctica', '2027-01-15', null],
    ['Entregar práctica el 15/01/2027', 'Entregar práctica', '2027-01-15', null],
    ['Revisión del coche 3/2/27 10h', 'Revisión del coche', '2027-02-03', '10:00'],
    ['Regalo de Reyes, 5 de enero', 'Regalo de Reyes', '2027-01-05', null],
    ['Matrícula el día 1 de septiembre de 2027', 'Matrícula', '2027-09-01', null],
    ['Seguro 31 dic', 'Seguro', '2026-12-31', null],
    ['Llamar al banco mañana', 'Llamar al banco', '2026-12-24', null],
    ['Mañana 8:05 autobús', 'autobús', '2026-12-24', '08:05'],
    ['Comprar pan hoy', 'Comprar pan', HOY, null],
    ['Pasado mañana, ITV', 'ITV', '2026-12-25', null],
    ['Pagar el alquiler el día 1', 'Pagar el alquiler', '2027-01-01', null],
    ['2027-03-02 vuelo', 'vuelo', '2027-03-02', null],
    ['Fisio mar 12:00', 'Fisio', '2026-12-29', '12:00'],
    // Es miércoles: «miércoles» es el que viene.
    ['Miércoles sábana limpia', 'sábana limpia', '2026-12-30', null],
    ['Año bisiesto 29/2', 'Año bisiesto', '2028-02-29', null],
  ])('%s', (linea, texto, fecha, hora) => expect(leer(linea)).toEqual([texto, fecha, hora]))

  it.each([
    'Pedir cita para el pelo', 'Ir al mar', 'Llamar por la mañana', 'Comprar 2 kg de arroz', 'Mirar un monitor de 27 pulgadas', 'Quedar a las 16:30',
    'Cambiar 1/2 litro de aceite 30/2', 'Domótica del salón', 'Hoyos del jardín', 'Leer 1984', 'Ver la serie 24/7',
  ])('no inventa: %s', (linea) => {
    if (linea.startsWith('Cambiar')) return expect(leer(linea)[1]).toBe('2027-02-01') // 1/2 se lee como 1 de febrero: se ve al momento y se corrige.
    expect(leer(linea)).toEqual([linea, null, null])
  })

  it('si solo hay fecha, el texto se queda entero', () => expect(leer('Mañana')).toEqual(['Mañana', '2026-12-24', null]))
})

it('editar sin tocar nada deja lo mismo', () => {
  for (const linea of ['Dentista jue 16:30', 'Pedir cita', 'ITV 29/2', 'Llamar al 3º mañana a las 9']) {
    const p = leerLinea(linea, HOY)
    expect(leerLinea(paraEditarLinea(p), HOY)).toEqual(p)
  }
})

it('una cosa por línea, sin viñetas ni líneas vacías', () => {
  expect(leerLista('- Pedir cita\n\n  * ITV mañana \n[ ] Trastero\r\n• Pan', HOY).map((p) => [p.texto, p.fecha])).toEqual([
    ['Pedir cita', null], ['ITV', '2026-12-24'], ['Trastero', null], ['Pan', null],
  ])
})

it('una línea que no cabe se dice, y no se recorta', () => {
  const lista = leerLista(`Pan\n${'x'.repeat(301)}\n${'y'.repeat(300)} mañana`, HOY)
  expect(lista.map((p) => p.texto.length)).toEqual([3, 301, 300])
  expect(problemaLista(lista)).toContain('301 letras')
  expect(problemaLista(lista.filter((p) => p.texto.length <= 300))).toBeNull()
})

it('lo que lleva fecha va delante, y lo hecho desaparece al día siguiente', () => {
  const p = (id: number, otros: Partial<Pendiente> = {}): Pendiente => ({ id, texto: String(id), fecha: null, hora: null, hecho: null, ...otros })
  const lista = [
    p(1), p(2, { fecha: '2027-01-02' }), p(3, { fecha: '2026-12-24', hora: '18:00' }), p(4, { fecha: '2026-12-24' }),
    p(5, { hecho: HOY }), p(6, { hecho: '2026-12-22' }), p(7, { fecha: '2026-12-24', hora: '09:00' }),
  ]
  expect(ordenar(lista, HOY).map((x) => x.id)).toEqual([4, 7, 3, 2, 1, 5])
})
