import { expect, it } from 'vitest'
import { hex, type Rgb } from '../paisaje/rejilla'
import { MALAGA } from './ciudad'
import { aspecto, calcularTramos, claveTramos, direccionHistorico, escribirTramos, FONDO_GRADOS, leerTramos, tramoDe, TRAMOS_MALAGA } from './tramos'

const luz = (c: Rgb) => c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i]!, 0)
const contraste = (a: Rgb, b: Rgb) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p) as [number, number]; return (x + 0.05) / (y + 0.05) }

it('en Málaga, cada tramo empieza donde se pidió', () => {
  expect([-3, 8, 9, 15, 16, 24, 25, 32, 33, 41].map((g) => tramoDe(g, TRAMOS_MALAGA))).toEqual([
    'muchoFrio', 'muchoFrio', 'fresco', 'fresco', 'templado', 'templado', 'calor', 'calor', 'muchoCalor', 'muchoCalor',
  ])
})

it('el color cambia poco a poco, se lee siempre y solo hay escarcha o sofoco en los extremos', () => {
  for (const t of [TRAMOS_MALAGA, { muchoFrio: -14, fresco: -2, templado: 9, calor: 21 }, { muchoFrio: 13, fresco: 16, templado: 20, calor: 25 }])
    for (let g = -30; g <= 50; g++) {
      const a = aspecto(g, t)
      const b = aspecto(g + 1, t)
      expect(contraste(a.color, hex(FONDO_GRADOS)), `${g}°`).toBeGreaterThan(5.5)
      expect(Math.max(...a.color.map((v, i) => Math.abs(v - b.color[i]!))), `de ${g}° a ${g + 1}°`).toBeLessThanOrEqual(110)
      expect(a.escarcha > 0).toBe(a.tramo === 'muchoFrio')
      expect(a.sofoco > 0).toBe(a.tramo === 'muchoCalor')
    }
})

const anos = (max: (d: number) => number, min: (d: number) => number, dias = 1826) => ({ daily: { temperature_2m_max: Array.from({ length: dias }, (_, i) => max(i)), temperature_2m_min: Array.from({ length: dias }, (_, i) => min(i)) } })
const onda = (d: number) => Math.sin((d / 365) * 2 * Math.PI)

it('en otra ciudad los tramos salen de su propio histórico', () => {
  const frio = calcularTramos(anos((d) => 5 + 14 * onda(d), (d) => -3 + 12 * onda(d)))!
  expect(frio.muchoFrio).toBeLessThan(-7)
  expect(frio.templado).toBeLessThan(14)
  // Donde todo el año hace lo mismo, los tramos siguen siendo cinco.
  const igual = calcularTramos(anos(() => 28, () => 24))!
  expect([igual.fresco - igual.muchoFrio, igual.templado - igual.fresco, igual.calor - igual.templado].every((n) => n >= 3)).toBe(true)
})

it('con una respuesta rara no se inventa nada', () => {
  for (const mala of [null, {}, { error: true }, { daily: {} }, anos(() => 20, () => 10, 100), { daily: { temperature_2m_max: ['x'], temperature_2m_min: [1] } }]) expect(calcularTramos(mala)).toBeNull()
})

it('guardados y leídos son los mismos, y lo estropeado no se usa', () => {
  expect(leerTramos(escribirTramos(TRAMOS_MALAGA))).toEqual(TRAMOS_MALAGA)
  for (const malo of [undefined, '', '1|2|3', '1|2|3|4|5', '4|3|2|1', 'a|b|c|d', '1||3|4']) expect(leerTramos(malo)).toBeNull()
  expect(claveTramos({ latitud: -89.999, longitud: -179.999 }).length).toBeLessThanOrEqual(60)
  expect(direccionHistorico(MALAGA, 2026)).toContain('latitude=36.72&longitude=-4.42&start_date=2021-01-01&end_date=2025-12-31')
})
