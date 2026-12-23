import { describe, expect, it } from 'vitest'
import { alturaSol, astroVisible, diaSolar, faseLunar } from './astros'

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
  it('acierta lunas conocidas con menos de un día de error', () => {
    expect(distancia(faseLunar(utc(2024, 4, 8, 18, 21)), 0)).toBeLessThan(1 / 29.53)
    expect(distancia(faseLunar(utc(2024, 1, 25, 17, 54)), 0.5)).toBeLessThan(1 / 29.53)
  })
})
