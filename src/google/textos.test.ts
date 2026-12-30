import { expect, test } from 'vitest'
import { momento, pideEnlace, resumenGoogle, textoEstado, textoFallo, textoReconectar } from './textos'
import type { CalendarioGoogle, MotivoGoogle } from './tipos'

const ahora = new Date(2026, 11, 23, 12, 0)
const ms = (dia: number, h: number, m = 0) => new Date(2026, 11, dia, h, m).getTime()
const calendario = (id: number, visible = true): CalendarioGoogle => ({ id, clave: `clave${id}`, nombre: `C${id}`, color: 'cielo', visible })
const estado = (actualizado: number | null, fallo: MotivoGoogle | null = null) => ({ actualizado, fallo })

test('cuándo se actualizó, sin pensar qué día es hoy', () => {
  expect(momento(ms(23, 9, 5), ahora)).toBe('hoy a las 9:05')
  expect(momento(ms(22, 20, 15), ahora)).toBe('ayer a las 20:15')
  expect(momento(ms(20, 9), ahora)).toMatch(/^el 20 dic.* a las 9:00$/)
})

test('un fallo dice qué pasa y de cuándo es lo que se ve', () => {
  expect(textoEstado(undefined, ahora)).toBe('Todavía sin descargar.')
  expect(textoEstado(estado(ms(23, 9)), ahora)).toBe('Actualizado hoy a las 9:00.')
  expect(textoEstado(estado(ms(23, 9), 'red'), ahora)).toBe('No hay conexión con Google. Actualizado hoy a las 9:00.')
  expect(textoEstado(estado(null, 'enlace'), ahora)).toBe(textoFallo('enlace'))
})

test('antes de restaurar se dice qué calendarios hay que volver a conectar', () => {
  const texto = (nombres: string[], sinNombre = 0) => textoReconectar({ nombres, sinNombre })
  expect(texto([])).toBe('')
  expect(texto(['Trabajo'])).toBe('Después tendrás que volver a conectar con Google «Trabajo», pegando su enlace secreto: las copias no lo llevan.')
  expect(texto(['Trabajo', 'Casa', 'Coro'])).toContain('«Trabajo», «Casa» y «Coro», pegando sus enlaces secretos')
  expect(texto([], 1)).toContain('un calendario que ahora no puedo nombrar, pegando su enlace')
  expect(texto([], 2)).toContain('2 calendarios que ahora no puedo nombrar, pegando sus enlaces')
})

test('solo piden otro enlace los fallos que no se arreglan solos', () => {
  expect((['red', 'enlace', 'sin_enlace', 'llavero', 'raro', 'ilegible'] as const).filter(pideEnlace)).toEqual(['enlace', 'sin_enlace'])
})

test('de varios calendarios se dice el más atrasado, y los que no se ven no cuentan', () => {
  const estados = new Map([[1, estado(ms(23, 11))], [2, estado(ms(22, 8), 'red')], [3, estado(ms(1, 8), 'raro')]])
  const todos = [calendario(1), calendario(2), calendario(3, false)]
  expect(resumenGoogle(todos, estados, ahora)).toBe('No hay conexión con Google. Google actualizado ayer a las 8:00')
  expect(resumenGoogle([calendario(1)], estados, ahora)).toBe('Google actualizado hoy a las 11:00')
  expect(resumenGoogle([calendario(9)], estados, ahora)).toBe('Google sin descargar todavía')
})
