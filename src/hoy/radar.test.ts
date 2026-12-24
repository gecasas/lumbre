import { expect, it } from 'vitest'
import { colocarNombres, curvo, partir, vertices, type Nombre } from './radar'

const medir = (t: string) => t.length * 8
const ALTO = 18

it('cada valor va en su eje, el primero arriba y en el sentido del reloj', () => {
  // El cero se separa apenas del centro, para que se vea en qué eje está.
  expect(vertices([1, 0.5, 0, 1], 100)).toEqual([[0, -100], [50, 0], [0, 4], [-100, 0]])
  expect(curvo(vertices([1, 1, 1], 100))).toMatch(/^M0 -100C.*Z$/)
})

it('un nombre largo se parte en renglones y no pierde ni una letra', () => {
  const largo = 'Repasar los apuntes de Administración de sistemas operativos antes de cenar'
  const renglones = partir(largo, 150, medir)
  expect(renglones.join(' ')).toBe(largo)
  expect(Math.max(...renglones.map(medir))).toBeLessThanOrEqual(150)
  const palabra = 'Otorrinolaringólogo'.repeat(3)
  expect(partir(palabra, 150, medir).join('')).toBe(palabra)
  expect(partir('Leer', 150, medir)).toEqual(['Leer'])
})

it('los nombres no se pisan entre sí ni entran en la rueda, haya los que haya', () => {
  const RADIO = 130
  for (let n = 3; n <= 16; n++)
    for (const largo of [5, 24, 80]) {
      const nombres = Array.from({ length: n }, (_, i) => `${i} `.padEnd(largo, 'abcdef '))
      const cajas = colocarNombres(nombres, RADIO, 150, ALTO, medir).map((e: Nombre) => {
        const w = Math.max(...e.renglones.map(medir))
        const x = e.ancla === 'middle' ? e.x - w / 2 : e.ancla === 'end' ? e.x - w : e.x
        return { x, y: e.y, w, h: e.renglones.length * ALTO }
      })
      cajas.forEach((a, i) => {
        const [cx, cy] = [Math.max(a.x, Math.min(0, a.x + a.w)), Math.max(a.y, Math.min(0, a.y + a.h))]
        expect(Math.hypot(cx, cy), `${n} ejes de ${largo}: el ${i} entra en la rueda`).toBeGreaterThan(RADIO)
        for (const b of cajas.slice(i + 1))
          expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, `${n} ejes de ${largo}: se pisan`).toBe(false)
      })
    }
})
