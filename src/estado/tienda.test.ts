import { eventoDePendiente, pasadas } from '../calendario/agenda'
import { expect, it, vi } from 'vitest'
import { crearDatosEnMemoria } from '../datos/memoria'
import { TODOS_LOS_DIAS, UNO, type Habito } from '../habitos/tipos'
import { crearTienda } from './tienda'

const HOY = '2026-12-23'
const habito: Habito = {
  id: 1, orden: 1, sitio: null, nombre: 'Leer', tipo: 'si_no', color: 'coral', unidad: '', paso: UNO, enRueda: true, enTarjeta: false,
  configs: [{ desde: HOY, activo: true, dias: TODOS_LOS_DIAS, margen: 0, meta: UNO }],
  registros: new Map(), noHechos: new Set([HOY]),
}
async function preparar() {
  const datos = crearDatosEnMemoria({ habitos: [habito] })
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

it('el ánimo se completa a trozos, y vacío del todo desaparece', async () => {
  const { tienda } = await preparar()
  const ver = () => {
    const e = tienda.leer()
    return e.clase === 'lista' ? e.animos.get(HOY) : undefined
  }
  tienda.anotarAnimo(HOY, { animo: 4 })
  tienda.anotarAnimo(HOY, { nota: 'Bien' })
  expect(ver()).toEqual({ fecha: HOY, animo: 4, energia: null, nota: 'Bien' })
  await tienda.recargar()
  expect(ver()?.nota).toBe('Bien')
  tienda.anotarAnimo(HOY, { animo: null })
  tienda.anotarAnimo(HOY, { nota: '' })
  expect(ver()).toBeUndefined()
})

it('en una tarjeta suelta, apuntar un cero no es lo mismo que no apuntar', async () => {
  const { tienda } = await preparar()
  const id = await tienda.hacer((d) => d.crearTarjeta({ nombre: 'Café', color: 'arena', unidad: '', paso: UNO, archivada: false }))
  const ver = () => {
    const e = tienda.leer()
    return e.clase === 'lista' ? e.tarjetas[0]!.apuntes.get(HOY) : null
  }
  tienda.apuntar(id, HOY, 0)
  expect(ver()).toBe(0)
  tienda.apuntar(id, HOY, null)
  expect(ver()).toBeUndefined()
})

it('un pendiente con fecha pasa al calendario, y borrar una categoría no borra sus movimientos', async () => {
  const { tienda } = await preparar()
  const ver = () => tienda.leer() as Extract<ReturnType<typeof tienda.leer>, { clase: 'lista' }>
  await tienda.hacer((d) => d.guardarPendientes([{ id: null, texto: 'Dentista', fecha: '2026-12-30', hora: '16:30', hecho: null }]))
  const pendiente = ver().pendientes[0]!
  await tienda.hacer((d) => d.pasarACalendario(pendiente.id, eventoDePendiente(pendiente)!))
  expect([ver().pendientes, ver().eventos.map((e) => [e.titulo, e.fecha, e.hora])]).toEqual([[], [['Dentista', '2026-12-30', '16:30']]])

  const categoriaId = await tienda.hacer((d) => d.guardarCategoria({ id: null, nombre: 'Ocio', color: 'rosa', archivada: false }))
  await tienda.hacer((d) => d.guardarMovimiento({ id: null, fecha: HOY, concepto: 'Cena', centimos: -1850, categoriaId }))
  await tienda.hacer((d) => d.borrarCategoria(categoriaId))
  expect(ver().movimientos).toMatchObject([{ centimos: -1850, categoriaId: null }])
})

it('un botón suelto que no puede guardar lo dice, y no se queda callado', async () => {
  const { datos, tienda } = await preparar()
  datos.ordenarObjetivos = () => Promise.reject(new Error('Disco lleno'))
  tienda.intentar((d) => d.ordenarObjetivos([]))
  await vi.waitFor(() => expect(tienda.leerAviso()).toBe('No se ha guardado. Disco lleno'))
})

it('lo hecho o cambiado de día en «Se te pasó» deja de salir, y el evento sigue en el calendario', async () => {
  const { tienda } = await preparar()
  const ver = () => (tienda.leer() as Extract<ReturnType<typeof tienda.leer>, { clase: 'lista' }>).eventos
  const viejo = eventoDePendiente({ id: 0, texto: 'Comprar pilas', fecha: '2026-12-20', hora: null, hecho: null })!
  await tienda.hacer((d) => d.guardarPendientes([], [viejo]))
  const [e] = pasadas(ver(), HOY, '10:00')
  tienda.cambiarEvento({ ...e!, tarea: 'hecha' })
  expect([pasadas(ver(), HOY, '10:00').length, ver().length]).toEqual([0, 1])
  tienda.cambiarEvento(e!)
  expect(pasadas(ver(), HOY, '10:00')).toHaveLength(1)
})

it('el orden nuevo de objetivos y tarjetas se ve sin esperar, y si no se guarda vuelve el de antes', async () => {
  const objetivo = (id: number) => ({ id, nombre: `O${id}`, color: 'menta', nota: '', archivado: false, pasos: [] })
  const suelta = { id: 1, orden: 2, nombre: 'Agua', color: 'cielo', unidad: '', paso: UNO, archivada: false, apuntes: new Map() }
  const datos = crearDatosEnMemoria({ habitos: [{ ...habito, sitio: 1, enTarjeta: true }], tarjetas: [suelta], objetivos: [1, 2, 3].map(objetivo) })
  const tienda = crearTienda(datos)
  await tienda.recargar()
  const ver = () => {
    const e = tienda.leer()
    if (e.clase !== 'lista') throw new Error(e.clase)
    return { objetivos: e.objetivos.map((o) => o.id), habito: e.habitos[0]!.sitio, suelta: e.tarjetas[0]!.orden }
  }
  tienda.ordenarObjetivos([3, 1, 2])
  tienda.ordenarTarjetas([{ suelta: 1 }, { habito: 1 }])
  expect(ver()).toEqual({ objetivos: [3, 1, 2], habito: 2, suelta: 1 })
  await tienda.recargar()
  expect(ver()).toEqual({ objetivos: [3, 1, 2], habito: 2, suelta: 1 })
  datos.ordenarObjetivos = () => Promise.reject(new Error('Disco lleno'))
  tienda.ordenarObjetivos([1, 2, 3])
  await vi.waitFor(() => expect(ver().objetivos).toEqual([3, 1, 2]))
  expect(tienda.leerAviso()).toContain('Disco lleno')
})
