import { describe, expect, it } from 'vitest'
import { correr, llevarAntes, puestoConFlecha, puestoPara, type Sitio } from './ordenar'

const columna = (...altos: number[]): Sitio[] => {
  let y = 0
  return altos.map((alto) => { const s = { x: 0, y, ancho: 300, alto }; y += alto; return s })
}
const rejilla = (n: number, columnas: number): Sitio[] => Array.from({ length: n }, (_, i) => ({ x: (i % columnas) * 200, y: Math.floor(i / columnas) * 100, ancho: 180, alto: 90 }))
/** Coloca de verdad los altos con lo llevado en ese puesto, para probar que nada baila. */
const con = (altos: number[], de: number, a: number) => { const x = [...altos]; const [y] = x.splice(de, 1); x.splice(a, 0, y!); return columna(...x) }

describe('dónde cae lo que se arrastra', () => {
  it('sin moverse, se queda; en columna, pasa al cubrir la mitad del siguiente', () => {
    const s = columna(60, 60, 60, 60)
    expect([0, 29, 31, 91, 500].map((y) => puestoPara(s, 0, 0, y))).toEqual([0, 0, 1, 2, 3])
    expect([180, 151, 149, 89, -50].map((y) => puestoPara(s, 3, 0, y))).toEqual([3, 3, 2, 1, 0])
  })
  it('con altos distintos no va y viene: el puesto nuevo se da por bueno desde el mismo punto', () => {
    const altos = [40, 200, 60, 120, 40]
    for (let de = 0; de < altos.length; de++)
      for (let hueco = 0; hueco < altos.length; hueco++)
        for (let y = -40; y < 480; y += 7) {
          const uno = puestoPara(con(altos, de, hueco), hueco, 0, y)
          const dos = puestoPara(con(altos, de, uno), uno, 0, y)
          expect(dos, `${de} en ${hueco}, a ${y}`).toBe(uno)
        }
  })
  it('en rejilla va al sitio más cercano, con algo de agarre al suyo', () => {
    const s = rejilla(7, 3)
    expect(puestoPara(s, 0, 95, 0)).toBe(0)
    expect(puestoPara(s, 0, 102, 0)).toBe(0)
    expect(puestoPara(s, 0, 110, 0)).toBe(1)
    expect(puestoPara(s, 0, 390, 110)).toBe(5)
    expect(puestoPara(s, 5, 0, 900)).toBe(6)
  })
})

it('llevar delante de otro, al final, y sin perder a nadie', () => {
  expect(llevarAntes([1, 2, 3, 4], 4, 2)).toEqual([1, 4, 2, 3])
  expect(llevarAntes([1, 2, 3, 4], 1, null)).toEqual([2, 3, 4, 1])
  expect(llevarAntes([1, 2, 3, 4], 2, 3)).toEqual([1, 2, 3, 4])
  // Si el de al lado se ha borrado mientras, no se pierde lo que se lleva.
  expect(llevarAntes([1, 2, 3], 1, 9)).toEqual([2, 3, 1])
})

it('las flechas mueven uno a los lados y una fila arriba y abajo, sin salirse', () => {
  expect(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a'].map((t) => puestoConFlecha(t, 4, 9, 3))).toEqual([3, 5, 1, 7, null])
  expect([puestoConFlecha('ArrowUp', 1, 9, 3), puestoConFlecha('ArrowDown', 7, 9, 3), puestoConFlecha('ArrowDown', 1, 3, 1)]).toEqual([null, null, 2])
})

it('corre solo cerca de los bordes, y más deprisa cuanto más cerca', () => {
  expect([400, 90, 710].map((y) => correr(y, 0, 800))).toEqual([0, 0, 0])
  const [poco, mucho, fuera] = [60, 10, -200].map((y) => correr(y, 0, 800))
  expect(poco).toBeLessThan(0)
  expect(mucho).toBeLessThan(poco!)
  expect(fuera).toBe(-1500)
  expect(correr(795, 0, 800)).toBeGreaterThan(1000)
})
