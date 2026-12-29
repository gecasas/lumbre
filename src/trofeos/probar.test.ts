import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CONTENIDO_VACIO } from '../datos/datos'
import { crearDatosEnMemoria } from '../datos/memoria'
import { crearTienda } from '../estado/tienda'
import { hayForzado, leerForzado } from '../paisaje/forzado'
import { CLAVE_AVISAR, porAvisar } from './avisos'
import { FICHA, FICHAS } from './fichas'
import { alProbar, LAS_CINCO, leerPruebas, muestraDe, pararPruebas, probar, terminar } from './probar'
import { RAREZAS } from './rareza'

const ids = () => leerPruebas().map((p) => p.id)
beforeEach(pararPruebas)

describe('probar logros', () => {
  it('hay una muestra por categoría, y las cinco van de bronce a rubí', () => {
    for (const r of RAREZAS) expect(FICHA.get(muestraDe(r))?.rareza).toBe(r)
    expect(LAS_CINCO.map((id) => FICHA.get(id)!.rareza)).toEqual([...RAREZAS])
  })
  it('hacen cola en el orden en que se piden, y la misma dos veces son dos', () => {
    probar('gato')
    probar('gato')
    probar(...LAS_CINCO)
    expect(ids()).toEqual(['gato', 'gato', ...LAS_CINCO])
    expect(new Set(leerPruebas().map((p) => p.vez)).size).toBe(7)
    terminar(leerPruebas()[0]!, new Map(), () => undefined)
    expect(ids()).toEqual(['gato', ...LAS_CINCO])
  })
  it('ni lanza el evento ni cuenta como forzar el paisaje', () => {
    probar('dragon')
    expect([hayForzado(leerForzado()), leerForzado().sorpresa]).toEqual([false, null])
  })

  const conAlbum = async () => {
    const datos = crearDatosEnMemoria({
      ...CONTENIDO_VACIO,
      ajustes: new Map([['sorpresa.gato', '3|2026-01-01T10:00|2026-05-01T10:00'], ['salida.dragon', '2026-05-02T10:00'], [CLAVE_AVISAR, 'gato,dragon']]),
    })
    const tienda = crearTienda(datos)
    await tienda.recargar()
    const leer = () => { const e = tienda.leer(); if (e.clase !== 'lista') throw new Error('sin cargar'); return e }
    return { datos, tienda, leer }
  }
  it('probarlos todos no cambia nada guardado, ni el aviso pendiente del mismo evento', async () => {
    const { datos, tienda, leer } = await conAlbum()
    const [antes, guardado] = [structuredClone(leer().ajustes), structuredClone(await datos.cargar())]
    const guardar = vi.fn((clave: string, valor: string | null) => tienda.ajustar(clave, valor))
    probar(...FICHAS.map((f) => f.id))
    while (leerPruebas().length) terminar(leerPruebas()[0]!, leer().ajustes, guardar)
    expect(guardar).not.toHaveBeenCalled()
    expect(leer().ajustes).toEqual(antes)
    expect(await datos.cargar()).toEqual(guardado)
    // El de verdad sí se gasta al salir.
    terminar({ id: 'gato' }, leer().ajustes, guardar)
    expect(porAvisar(leer().ajustes)).toEqual(['dragon'])
  })
  it('parar vacía las muestras y no pierde ningún aviso de verdad', async () => {
    const { leer } = await conAlbum()
    const avisado = vi.fn()
    const dejar = alProbar(avisado)
    probar(...LAS_CINCO)
    const enPantalla = leerPruebas()[0]!
    pararPruebas()
    expect(ids()).toEqual([])
    // La que estaba saliendo termina de irse cuando ya no está en la cola, aunque se haya pedido otra.
    probar('ovni')
    terminar(enPantalla, leer().ajustes, () => { throw new Error('una muestra no guarda') })
    expect(ids()).toEqual(['ovni'])
    expect(porAvisar(leer().ajustes)).toEqual(['gato', 'dragon'])
    dejar()
    const veces = avisado.mock.calls.length
    pararPruebas()
    expect(avisado).toHaveBeenCalledTimes(veces)
  })
})
