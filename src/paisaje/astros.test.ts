import { describe, expect, it } from 'vitest'
import { alturaSol, astroVisible, diaSolar, faseLunar, fraccionIluminada, lunaIluminada } from './astros'

const utc = (a: number, m: number, d: number, h = 12, min = 0) => new Date(Date.UTC(a, m - 1, d, h, min))
const minutos = (d: Date) => d.getUTCHours() * 60 + d.getUTCMinutes()

describe('sol en Málaga', () => {
  it('da días largos en verano y cortos en invierno', () => {
    const horas = (f: Date) => (diaSolar(f).puesta.getTime() - diaSolar(f).amanecer.getTime()) / 3_600_000
    expect(horas(utc(2026, 6, 21))).toBeCloseTo(14.65, 1)
    expect(horas(utc(2026, 12, 21))).toBeCloseTo(9.65, 1)
  })

  it('el amanecer y la puesta coinciden con el sol en el horizonte', () => {
    for (const mes of [1, 3, 6, 9, 12]) {
      const { amanecer, puesta } = diaSolar(utc(2026, mes, 15))
      expect(alturaSol(amanecer)).toBeCloseTo(-0.833, 1)
      expect(alturaSol(puesta)).toBeCloseTo(-0.833, 1)
    }
  })

  it('el mediodía solar cae donde manda la longitud', () => {
    // 4,42° oeste son 17,7 min de retraso; la ecuación del tiempo es casi cero a mediados de abril.
    expect(Math.abs(minutos(diaSolar(utc(2026, 4, 15)).mediodia) - 737.7)).toBeLessThan(2)
  })

  it('el cambio de hora no mueve el amanecer real', () => {
    const antes = diaSolar(utc(2026, 3, 28)).amanecer
    const despues = diaSolar(utc(2026, 3, 29)).amanecer
    const salto = (despues.getTime() - antes.getTime()) / 60_000 - 1440
    expect(Math.abs(salto)).toBeLessThan(3)
  })
})

describe('astro visible', () => {
  it('sol de día y luna de noche, sin huecos ni saltos de avance', () => {
    let previo = astroVisible(utc(2026, 12, 23, 0))
    for (let m = 5; m < 1440 * 2; m += 5) {
      const a = astroVisible(new Date(utc(2026, 12, 23, 0).getTime() + m * 60_000))
      expect(a.avance).toBeGreaterThanOrEqual(0)
      expect(a.avance).toBeLessThanOrEqual(1)
      if (a.cual === previo.cual) expect(a.avance).toBeGreaterThan(previo.avance)
      previo = a
    }
  })
})

describe('fase lunar', () => {
  const distancia = (a: number, b: number) => Math.min(Math.abs(a - b), 1 - Math.abs(a - b))
  // Instantes publicados de cada fase, en hora universal. Varias son eclipses.
  const CONOCIDAS: [string, number, Date][] = [
    ['nueva', 0, utc(2024, 4, 8, 18, 21)],
    ['nueva', 0, utc(2025, 3, 29, 10, 58)],
    ['nueva', 0, utc(2026, 8, 12, 17, 37)],
    ['cuarto creciente', 0.25, utc(2024, 1, 18, 3, 53)],
    ['cuarto creciente', 0.25, utc(2024, 4, 15, 19, 13)],
    ['cuarto creciente', 0.25, utc(2025, 3, 6, 16, 32)],
    ['llena', 0.5, utc(2024, 1, 25, 17, 54)],
    ['llena', 0.5, utc(2025, 3, 14, 6, 55)],
    ['llena', 0.5, utc(2026, 3, 3, 11, 38)],
    ['cuarto menguante', 0.75, utc(2024, 1, 4, 3, 30)],
    ['cuarto menguante', 0.75, utc(2024, 4, 2, 3, 15)],
    ['cuarto menguante', 0.75, utc(2025, 3, 22, 11, 29)],
  ]
  it.each(CONOCIDAS)('%s con menos de un día de error (%f, %s)', (_, fase, fecha) => {
    expect(distancia(faseLunar(fecha), fase)).toBeLessThan(1 / 29.53)
  })

  /** Parte encendida de cada mitad del disco, de 0 a 1. */
  const mitades = (fase: number) => {
    const cuenta = { izquierda: 0, derecha: 0, mitad: 0 }
    for (let y = -40; y <= 40; y++)
      for (let x = 1; x <= 40; x++) {
        if (x * x + y * y > 1600) continue
        cuenta.mitad++
        if (lunaIluminada(-x, y, 40, fase)) cuenta.izquierda++
        if (lunaIluminada(x, y, 40, fase)) cuenta.derecha++
      }
    return { izquierda: cuenta.izquierda / cuenta.mitad, derecha: cuenta.derecha / cuenta.mitad }
  }
  it('la creciente se enciende por la derecha y la menguante por la izquierda', () => {
    for (const fase of [0.06, 0.125, 0.2, 0.3, 0.375, 0.44]) expect(mitades(fase).derecha).toBeGreaterThan(mitades(fase).izquierda)
    for (const fase of [0.56, 0.625, 0.7, 0.8, 0.875, 0.94]) expect(mitades(fase).izquierda).toBeGreaterThan(mitades(fase).derecha)
  })
  it('la fracción iluminada va de 0 en nueva a 1 en llena', () => {
    expect([0, 0.25, 0.5, 0.75].map((f) => Math.round(fraccionIluminada(f) * 100))).toEqual([0, 50, 100, 50])
  })
  it('nueva apagada, llena entera y cuartos a medias', () => {
    expect(mitades(0)).toEqual({ izquierda: 0, derecha: 0 })
    expect(mitades(0.5).izquierda).toBeGreaterThan(0.97)
    expect(mitades(0.5).derecha).toBeGreaterThan(0.97)
    expect(mitades(0.25).derecha).toBeGreaterThan(0.97)
    expect(mitades(0.25).izquierda).toBe(0)
    expect(mitades(0.75).izquierda).toBeGreaterThan(0.97)
    expect(mitades(0.75).derecha).toBe(0)
  })
})
