import { expect, it, vi } from 'vitest'
import { crearDatosEnMemoria } from '../datos/memoria'
import { TODOS_LOS_DIAS, UNO, type Habito } from '../habitos/tipos'
import { crearTienda } from './tienda'

const HOY = '2026-12-23'
const habito: Habito = {
  id: 1, orden: 1, nombre: 'Leer', tipo: 'si_no', color: 'coral', unidad: '', paso: UNO, enRueda: true,
  configs: [{ desde: HOY, activo: true, dias: TODOS_LOS_DIAS, margen: 0, meta: UNO }],
  registros: new Map(), noHechos: new Set([HOY]),
}
async function preparar() {
  const datos = crearDatosEnMemoria([habito])
  const tienda = crearTienda(datos)
  await tienda.recargar()
  const ver = () => {
    const e = tienda.leer()
    if (e.clase !== 'lista') throw new Error(e.clase)
    return e.habitos[0]!
  }
  return { datos, tienda, ver }
}

it('la marca se ve antes de guardarse, y olvida el «No lo hice»', async () => {
  const { datos, tienda, ver } = await preparar()
  let guardar = () => {}
  datos.marcar = () => new Promise((listo) => (guardar = listo))
  tienda.marcar(1, HOY, UNO)
  expect([ver().registros.get(HOY), ver().noHechos.size]).toEqual([UNO, 0])
  guardar()
})

it('si no se puede guardar, vuelve a lo que hay en el disco y avisa', async () => {
  const { datos, tienda, ver } = await preparar()
  datos.marcar = () => Promise.reject(new Error('Disco lleno'))
  tienda.marcar(1, HOY, UNO)
  await vi.waitFor(() => expect(ver().registros.size).toBe(0))
  expect(tienda.leerAviso()).toBe('No se ha guardado. Disco lleno')
})

it('una marca hecha mientras se relee no se pierde de vista', async () => {
  const { datos, tienda, ver } = await preparar()
  const cargar = datos.cargar.bind(datos)
  let veces = 0
  datos.cargar = async () => {
    const antiguo = await cargar()
    if (veces++ === 0) tienda.marcar(1, HOY, UNO)
    return antiguo
  }
  await tienda.recargar()
  expect(ver().registros.get(HOY)).toBe(UNO)
  expect(veces).toBe(2)
})
