import { expect, it } from 'vitest'
import { enOrden, moverPaso, problemaObjetivo, progresoDe } from './progreso'
import type { Objetivo } from './tipos'

const o = (id: number, hechos: boolean[], archivado = false): Objetivo => ({
  id, nombre: `O${id}`, color: 'menta', nota: '', archivado, pasos: hechos.map((h, i) => ({ id: id * 10 + i, texto: `Paso ${i}`, hecho: h ? '2026-12-01' : null })),
})

it('el siguiente paso es el primero sin hacer, aunque haya otros hechos después', () => {
  expect(progresoDe(o(1, [true, false, true, false]))).toMatchObject({ hechos: 2, total: 4, parte: 0.5, siguiente: { id: 11 }, completado: false })
  expect(progresoDe(o(1, [true, true]))).toMatchObject({ parte: 1, siguiente: null, completado: true })
})
it('sin pasos no está completado', () => expect(progresoDe(o(1, []))).toEqual({ hechos: 0, total: 0, parte: 0, siguiente: null, completado: false }))
it('lo completado va al final y lo archivado no sale', () => {
  expect(enOrden([o(1, [true]), o(2, [false]), o(3, [false], true), o(4, [])]).map((x) => x.id)).toEqual([2, 4, 1])
})
it('mover un paso no pierde ninguno', () => {
  expect([moverPaso([1, 2, 3], 0, 2), moverPaso([1, 2, 3], 2, 0), moverPaso([1, 2, 3], 0, 3)]).toEqual([[2, 3, 1], [3, 1, 2], [1, 2, 3]])
})
it('dice qué falta para guardar', () => {
  expect(problemaObjetivo({ nombre: 'Aprobar', pasos: [] })).toBeNull()
  expect(problemaObjetivo({ nombre: ' ', pasos: [] })).not.toBeNull()
  expect(problemaObjetivo({ nombre: 'Aprobar', pasos: [{ texto: '' }] })).not.toBeNull()
  expect(problemaObjetivo({ nombre: 'Aprobar', pasos: [{ texto: 'x'.repeat(201) }] })).toContain('largo')
})
