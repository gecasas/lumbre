import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Apertura } from '../datos/datos'
import { crearDatosEnMemoria } from '../datos/memoria'
import { crearTienda } from '../estado/tienda'
import { idioma, ponerIdioma } from '../idioma'
import { seguirIdioma } from '../idioma/arranque'
import { CLAVE_IDIOMA, type Arranque } from '../idioma/elegir'
import { contenidoDeEjemplo } from '../desarrollo/datosDePrueba'

const NUEVO: Arranque = { elegido: null, sistema: 'en', deAntes: false }
const guardado = new Map<string, string>()
beforeEach(() => {
  guardado.clear()
  vi.stubGlobal('localStorage', { getItem: (c: string) => guardado.get(c) ?? null, setItem: (c: string, v: string) => guardado.set(c, v) })
  vi.stubGlobal('document', { documentElement: { lang: '' } })
})
afterEach(() => { vi.unstubAllGlobals(); ponerIdioma('es') })

/** Como la de la tienda: hasta aceptar, lo único que se puede hacer es aceptar. */
function preparar(contenido = {}, trasAceptar?: Apertura) {
  const datos = crearDatosEnMemoria(contenido)
  const pedido: string[] = []
  let aceptado = false
  let pendiente = trasAceptar
  const cargar = datos.cargar.bind(datos)
  const ajustar = datos.ajustar.bind(datos)
  datos.cargar = () => (aceptado ? (pendiente ? Promise.resolve(pendiente) : cargar()) : Promise.resolve({ clase: 'sin_permiso', trae: false }))
  datos.ajustar = (c, v) => { pedido.push(`${c}=${v}`); return aceptado && !pendiente ? ajustar(c, v) : Promise.reject(new Error('Sin abrir.')) }
  datos.aceptar = () => { pedido.push('aceptar'); aceptado = true; return Promise.resolve() }
  const tienda = crearTienda(datos, NUEVO)
  seguirIdioma(tienda)
  const ajustes = () => { const e = tienda.leer(); return e.clase === 'lista' ? e.ajustes : null }
  return { datos, tienda, pedido, ajustes, abrir: () => { pendiente = undefined } }
}

it('hasta aceptar no se guarda nada, y el idioma elegido se guarda después', async () => {
  const { tienda, pedido, ajustes } = preparar()
  await tienda.recargar()
  expect([tienda.leer().clase, idioma]).toEqual(['sin_permiso', 'en'])
  const avisos = vi.fn()
  tienda.suscribir(avisos)
  const antes = tienda.leer()
  tienda.elegirIdioma('es')
  expect([idioma, document.documentElement.lang, avisos.mock.calls.length]).toEqual(['es', 'es', 1])
  expect(tienda.leer()).not.toBe(antes)
  expect([pedido, guardado.size]).toEqual([[], 0])
  await tienda.hacer((d) => d.aceptar())
  expect(pedido).toEqual(['aceptar', `${CLAVE_IDIOMA}=es`])
  expect([ajustes()?.get(CLAVE_IDIOMA), idioma, guardado.get('lumbre.idioma')]).toEqual(['es', 'es', 'es'])
  // Ya no manda: en Ajustes se cambia como siempre.
  tienda.ajustar(CLAVE_IDIOMA, 'en')
  await tienda.recargar()
  expect(ajustes()?.get(CLAVE_IDIOMA)).toBe('en')
})

it('lo que se acaba de elegir manda sobre el idioma de los datos de la web', async () => {
  const { tienda, ajustes } = preparar({ ...contenidoDeEjemplo('normal', '2026-12-31'), ajustes: new Map([[CLAVE_IDIOMA, 'en']]) })
  await tienda.recargar()
  tienda.elegirIdioma('es')
  await tienda.hacer((d) => d.aceptar())
  expect([ajustes()?.get(CLAVE_IDIOMA), idioma]).toEqual(['es', 'es'])
})

it('si al aceptar hay que cerrar la otra, el idioma espera y no se pierde', async () => {
  const { tienda, pedido, ajustes, abrir } = preparar({}, { clase: 'problema', problema: 'otra_abierta', detalle: '', copias: [] })
  await tienda.recargar()
  tienda.elegirIdioma('es')
  await tienda.hacer((d) => d.aceptar())
  expect([tienda.leer().clase, idioma, pedido]).toEqual(['problema', 'es', ['aceptar']])
  abrir()
  await tienda.recargar()
  expect(ajustes()?.get(CLAVE_IDIOMA)).toBe('es')
})

it('si no se puede anotar, se queda en la misma pantalla', async () => {
  const { datos, tienda } = preparar()
  datos.aceptar = () => Promise.reject(new Error('Disco lleno'))
  await tienda.recargar()
  await expect(tienda.hacer((d) => d.aceptar())).rejects.toThrow('Disco lleno')
  expect(tienda.leer().clase).toBe('sin_permiso')
})
