import { expect, it } from 'vitest'
import { celebrar, tomarCelebracion } from '../paisaje/celebraciones'
import { celebracionDe, yaCelebrado } from './celebrar'
import type { Objetivo } from './tipos'

const objetivo = (hechos: (string | null)[]): Objetivo => ({ id: 7, nombre: 'Nadar 1 km', color: '#fff', nota: '', archivado: false, pasos: hechos.map((hecho, i) => ({ id: i + 1, texto: `Paso ${i + 1}`, hecho })) })

it('cada paso se celebra una vez, y el último celebra el objetivo entero', () => {
  const ajustes = new Map<string, string>()
  const marca = (o: Objetivo, id: number) => {
    const { cual, apuntar } = celebracionDe([o], ajustes, id)
    for (const [c, v] of apuntar) ajustes.set(c, v)
    return cual
  }
  expect(marca(objetivo([null, null]), 1)).toBe('paso')
  // Desmarcado y vuelto a marcar.
  expect(marca(objetivo([null, null]), 1)).toBeNull()
  expect(marca(objetivo(['2026-01-01', null]), 2)).toBe('objetivo')
  expect(marca(objetivo(['2026-01-01', null]), 2)).toBeNull()
  // Completarlo por otro paso tampoco lo repite.
  expect(marca(objetivo([null, '2026-01-01']), 1)).toBeNull()
  for (const [c, v] of ajustes) expect(c.length <= 60 && v.length <= 60).toBe(true)
})

it('un paso ya hecho o que no existe no celebra nada, y con otro texto es otro paso', () => {
  expect(celebracionDe([objetivo(['2026-01-01'])], new Map(), 1).cual).toBeNull()
  expect(celebracionDe([objetivo([null])], new Map(), 99).cual).toBeNull()
  expect(celebracionDe([objetivo([null, null])], new Map([['celebrado.paso.1', 'Otra cosa']]), 1).cual).toBe('paso')
})

it('lo que ya estaba hecho antes de haber celebraciones no se celebra al desmarcarlo y marcarlo', () => {
  const lleno = objetivo(['2026-01-01', '2026-01-02'])
  const ajustes = new Map(yaCelebrado([lleno], 2))
  expect(celebracionDe([objetivo(['2026-01-01', null])], ajustes, 2)).toEqual({ cual: null, apuntar: [] })
  expect(yaCelebrado([objetivo([null, null])], 1)).toEqual([])
})

it('si se juntan varias, solo queda la grande, y se toma una vez', () => {
  celebrar('paso')
  celebrar('objetivo')
  celebrar('paso')
  expect([tomarCelebracion(), tomarCelebracion()]).toEqual(['objetivo', null])
})
