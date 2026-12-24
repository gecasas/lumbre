import { expect, it } from 'vitest'
import { CATALOGO } from './catalogo'
import { anotarSalida, claveSorpresa, elegir, instante, leerHistorial } from './cuando'
import { TIEMPOS } from './escena'
import { azar } from './rejilla'
import type { Momento } from './sorpresa'

const CALMA: Momento = { mes: 3, dia: 10, hora: 12, noche: false, tiempo: 'despejado', cienDias: false }
interface Vista { id: string; cuando: number }

/** Alguien que abre la app tres ratos al día, de 20 minutos, durante `dias`. */
function vivir(desde: Date, dias: number, semilla: number, cien = -1): Vista[] {
  const rnd = azar(semilla)
  const ajustes = new Map<string, string>()
  const vistas: Vista[] = []
  for (let d = 0; d < dias; d++)
    for (const hora of [8, 14, 22])
      for (let min = 0; min < 20; min++) {
        const ahora = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate() + d, hora, min)
        const m: Momento = { mes: ahora.getMonth() + 1, dia: ahora.getDate(), hora, noche: hora === 22, tiempo: 'despejado', cienDias: d === cien }
        const historial = leerHistorial(ajustes)
        const s = elegir(CATALOGO, historial, instante(desde), m, ahora, rnd)
        if (!s) continue
        expect(s.puede?.(m) ?? true).toBe(true)
        ajustes.set(claveSorpresa(s.id), anotarSalida(historial.get(s.id), ahora))
        vistas.push({ id: s.id, cuando: ahora.getTime() })
      }
  return vistas
}
const clase = (id: string) => CATALOGO.find((s) => s.id === id)!.frecuencia

it('en cuatro meses, cada clase sale con su frecuencia y el paisaje está casi siempre en calma', () => {
  for (const semilla of [1, 2, 3]) {
    const vistas = vivir(new Date(2026, 8, 1), 120, semilla)
    const cuantas = (c: string) => vistas.filter((v) => clase(v.id) === c).length
    expect(cuantas('diaria')).toBeGreaterThan(75)
    expect(cuantas('diaria')).toBeLessThanOrEqual(135)
    expect(cuantas('semanal')).toBeGreaterThanOrEqual(12)
    expect(cuantas('semanal')).toBeLessThanOrEqual(23)
    expect(cuantas('mensual')).toBeGreaterThanOrEqual(3)
    expect(cuantas('mensual')).toBeLessThanOrEqual(6)
    // Nunca dos en el mismo rato, ni la misma dos veces seguidas en menos de día y medio.
    vistas.forEach((v, i) => {
      // El Boquerón puede acudir a su señal un rato después.
      const acude = v.id === 'enmascarado' && vistas[i - 1]?.id === 'foco'
      if (acude) expect(v.cuando - vistas[i - 1]!.cuando).toBeGreaterThanOrEqual(3 * 60_000)
      else if (i) expect(v.cuando - vistas[i - 1]!.cuando).toBeGreaterThanOrEqual(90 * 60_000)
      const otra = vistas.slice(i + 1).find((o) => o.id === v.id)
      if (otra) expect(otra.cuando - v.cuando).toBeGreaterThanOrEqual(40 * 3_600_000)
    })
  }
})

it('los Reyes llegan el 5 de enero, y solo ese día', () => {
  const reyes = vivir(new Date(2026, 11, 26), 20, 4).filter((v) => v.id === 'reyes')
  expect(reyes.length).toBeGreaterThan(0)
  for (const v of reyes) expect(instante(new Date(v.cuando)).slice(0, 10)).toBe('2027-01-05')
})

it('los fuegos celebran los 100 días una vez, de noche', () => {
  const fuegos = vivir(new Date(2026, 8, 1), 60, 5, 30).filter((v) => v.id === 'fuegos')
  expect(fuegos.map((v) => instante(new Date(v.cuando)).slice(0, 13))).toEqual(['2026-10-01T22'])
})

it('El Boquerón acude a su señal algunas veces, un rato después y nunca a la vez', () => {
  let acude = 0
  for (let i = 0; i < 200; i++) {
    const foco = new Date(2026, 2, 1 + (i % 28), 22, i % 60)
    const historial = new Map([['foco', { veces: 1, primera: instante(foco), ultima: instante(foco) }]])
    const rnd = azar(i)
    for (let min = 0; min <= 40; min++) {
      const s = elegir(CATALOGO, historial, instante(foco), { ...CALMA, hora: 22, noche: true }, new Date(foco.getTime() + min * 60_000), rnd)
      if (!s) continue
      expect([s.id, min >= 3 && min <= 20]).toEqual(['enmascarado', true])
      acude++
      break
    }
  }
  expect(acude).toBeGreaterThan(50)
  expect(acude).toBeLessThan(150)
})

it('las raras no salen el primer día, y si se atrasa el reloj no sale nada de golpe', () => {
  const ahora = new Date(2026, 2, 10, 12)
  for (let i = 0; i < 40; i++) expect(['diaria', undefined]).toContain(elegir(CATALOGO, new Map(), instante(ahora), CALMA, ahora, azar(i))?.frecuencia)
  const manana = instante(new Date(2026, 2, 11, 12))
  expect(elegir(CATALOGO, new Map([['gato', { veces: 1, primera: manana, ultima: manana }]]), instante(ahora), CALMA, ahora, () => 0)).toBeNull()
})

it('el historial estropeado no se usa y anotar conserva la primera vez', () => {
  const ajustes = new Map([['sorpresa.gato', '2|2026-01-01T10:00|2026-01-05T10:00'], ['sorpresa.ovni', 'x|y'], ['bloque.rueda', 'no'], ['sorpresas.desde', '2026-01-01T10:00']])
  const h = leerHistorial(ajustes)
  expect([...h.keys()]).toEqual(['gato'])
  expect(anotarSalida(h.get('gato'), new Date(2026, 1, 1, 9, 5))).toBe('3|2026-01-01T10:00|2026-02-01T09:05')
})

it('el catálogo está bien formado: nada que añadir a mano y ningún dibujo roto', () => {
  expect(CATALOGO.length).toBeGreaterThanOrEqual(13)
  expect(new Set(CATALOGO.map((s) => s.id)).size).toBe(CATALOGO.length)
  for (const s of CATALOGO) {
    expect(claveSorpresa(s.id).length, s.id).toBeLessThanOrEqual(60)
    for (const f of s.retrato.filas) for (const letra of f) expect(letra === '.' || s.retrato.colores[letra], `${s.id}: «${letra}»`).toBeTruthy()
    // Tiene que poder salir alguna vez.
    const momentos = TIEMPOS.flatMap((tiempo) => [[3, 10], [1, 5], [8, 15]].flatMap(([mes, dia]) => [12, 22].map((hora): Momento => ({ mes: mes!, dia: dia!, hora, noche: hora > 20, tiempo, cienDias: true }))))
    expect(momentos.some((m) => s.puede?.(m) ?? true), s.id).toBe(true)
  }
})
