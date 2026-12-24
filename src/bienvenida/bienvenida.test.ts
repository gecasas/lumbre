import { expect, it } from 'vitest'
import { CONTENIDO_VACIO, type Contenido } from '../datos/datos'
import { crearDatosEnMemoria } from '../datos/memoria'
import { crearTienda } from '../estado/tienda'
import { UNO } from '../habitos/tipos'
import { CLAVE_BIENVENIDA, CON_AVISO, HECHA, tocaAviso, tocaBienvenida } from './bienvenida'
import { PLANTILLA, porCrear, prepararCreacion, textoCreado, textoCrear, type DePlantilla } from './plantilla'

const HOY = '2026-12-25'
const NADA = { habitos: [], tarjetas: [] }
const DE_SERIE = PLANTILLA.filter((p) => p.marcado)
const con = (c: Partial<Contenido>): Contenido => ({ ...CONTENIDO_VACIO, ...c })
const buscar = (nombre: string): DePlantilla => PLANTILLA.find((p) => p.nombre === nombre)!

it('la bienvenida sale con la app vacía, aunque la app ya haya anotado cosas suyas', () => {
  expect(tocaBienvenida(CONTENIDO_VACIO)).toBe(true)
  expect(tocaBienvenida(con({ ajustes: new Map([['tiempo.parte', '{}'], ['sorpresas.desde', '2026-12-25T10:00']]) }))).toBe(true)
})

it('no sale si ya se respondió, ni si hay cualquier cosa guardada', () => {
  for (const valor of [CON_AVISO, HECHA]) expect(tocaBienvenida(con({ ajustes: new Map([[CLAVE_BIENVENIDA, valor]]) }))).toBe(false)
  const algo = [{ id: 1 }] as never
  for (const clave of ['habitos', 'pausas', 'tarjetas', 'pendientes', 'eventos', 'movimientos', 'categorias', 'limites', 'objetivos'] as const)
    expect(tocaBienvenida(con({ [clave]: algo })), clave).toBe(false)
  expect(tocaBienvenida(con({ animos: new Map([[HOY, { fecha: HOY, animo: 3, energia: null, nota: '' }]]) }))).toBe(false)
})

it('los cinco de serie se crean como se pidió, desde hoy y sin nada marcado', () => {
  const { habitos, tarjetas } = prepararCreacion(DE_SERIE, NADA, HOY)
  expect(tarjetas).toEqual([])
  expect(habitos.map((h) => [h.datos.nombre, h.tipo, h.config.meta / UNO, h.datos.unidad, h.datos.paso / UNO, h.config.dias, h.config.margen])).toEqual([
    ['Hacer ejercicio', 'si_no', 1, '', 1, 0b0011111, 2],
    ['Beber agua', 'contador', 8, 'vasos', 1, 127, 1],
    ['Dormir', 'cantidad', 7.5, 'horas', 0.5, 127, 1],
    ['Leer', 'cantidad', 10, 'páginas', 5, 127, 1],
    ['Dejar el móvil antes de dormir', 'si_no', 1, '', 1, 127, 1],
  ])
  expect(habitos.every((h) => h.config.desde === HOY && h.config.activo && h.registros.length === 0)).toBe(true)
  // El bit 6 es el domingo.
  expect(buscar('Preparar el día siguiente')).toMatchObject({ dias: 0b1001111, margen: 1 })
})

it('los días y la meta cambiados en la lista son los que se guardan', () => {
  const leer = { ...buscar('Leer'), dias: 0b1100000, meta: 25 * UNO } as DePlantilla
  expect(prepararCreacion([leer], NADA, HOY).habitos[0]!.config).toMatchObject({ dias: 0b1100000, meta: 2500 })
})

it('los colores no se repiten mientras queden libres, y luego se reparten', () => {
  const colores = (elegidos: readonly DePlantilla[], ya: Parameters<typeof prepararCreacion>[1] = NADA) => {
    const v = prepararCreacion(elegidos, ya, HOY)
    return [...v.habitos.map((h) => h.datos.color), ...v.tarjetas.map((t) => t.color)]
  }
  expect(new Set(colores(DE_SERIE)).size).toBe(5)
  expect(new Set(colores(PLANTILLA.slice(-8))).size).toBe(8)
  const veces = new Map<string, number>()
  for (const c of colores(PLANTILLA)) veces.set(c, (veces.get(c) ?? 0) + 1)
  expect([veces.size, Math.min(...veces.values()), Math.max(...veces.values())]).toEqual([8, 2, 3])
  expect(colores(DE_SERIE, { habitos: [{ nombre: 'Guitarra', color: 'coral' }], tarjetas: [{ nombre: 'Peso', color: 'cielo' }] })).not.toEqual(expect.arrayContaining(['coral']))
})

it('no ofrece ni crea lo que ya existe, se escriba como se escriba', () => {
  const ya = { habitos: [{ nombre: ' BOLLERIA', color: 'coral' }, { nombre: 'beber  Agua', color: 'cielo' }], tarjetas: [{ nombre: 'cafés', color: 'arena' }] }
  const nombres = porCrear(ya).map((p) => p.nombre)
  expect(nombres).toHaveLength(PLANTILLA.length - 3)
  for (const n of ['Bollería', 'Beber agua', 'Cafés']) expect(nombres).not.toContain(n)
  // Aunque la lista se hubiera quedado antigua.
  const { habitos, tarjetas } = prepararCreacion(PLANTILLA, ya, HOY)
  expect([habitos.length, tarjetas.length]).toEqual([12, 2])
})

it('al crear se responde la bienvenida, sale el aviso una vez y la segunda vuelta no duplica', async () => {
  const tienda = crearTienda(crearDatosEnMemoria())
  await tienda.recargar()
  const ver = () => tienda.leer() as Extract<ReturnType<typeof tienda.leer>, { clase: 'lista' }>
  const crear = () => tienda.hacer((d) => d.crearVarios(prepararCreacion(PLANTILLA, ver(), HOY), [CLAVE_BIENVENIDA, CON_AVISO]))
  expect(tocaBienvenida(ver())).toBe(true)
  await crear()
  expect([tocaBienvenida(ver()), tocaAviso(ver().ajustes), ver().habitos.length, ver().tarjetas.length]).toEqual([false, true, 14, 3])
  await crear()
  expect([ver().habitos.length, ver().tarjetas.length, porCrear(ver())]).toEqual([14, 3, []])
  tienda.ajustar(CLAVE_BIENVENIDA, HECHA)
  await tienda.recargar()
  expect([tocaBienvenida(ver()), tocaAviso(ver().ajustes)]).toEqual([false, false])
})

it('si no se puede guardar, no queda nada y la bienvenida sigue ahí', async () => {
  const datos = crearDatosEnMemoria()
  datos.crearVarios = () => Promise.reject(new Error('Disco lleno'))
  const tienda = crearTienda(datos)
  await tienda.recargar()
  await expect(tienda.hacer((d) => d.crearVarios(prepararCreacion(DE_SERIE, NADA, HOY)))).rejects.toThrow('Disco lleno')
  expect(tocaBienvenida(tienda.leer() as never)).toBe(true)
})

it('el botón dice lo que va a crear', () => {
  expect([DE_SERIE, DE_SERIE.slice(0, 1), PLANTILLA.slice(-4), PLANTILLA.slice(-1), []].map(textoCrear)).toEqual([
    'Crear 5 hábitos', 'Crear 1 hábito', 'Crear 1 hábito y 3 tarjetas', 'Crear 1 tarjeta', 'Crear hábitos',
  ])
  expect(textoCreado(DE_SERIE)).toBe('Creado: 5 hábitos.')
})
