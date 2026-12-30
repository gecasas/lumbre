import { afterEach, describe, expect, it, vi } from 'vitest'
import { CLAVE_BIENVENIDA, HECHA } from '../bienvenida/bienvenida'
import { CONTENIDO_VACIO, type Contenido, type Datos } from '../datos/datos'
import { crearDatosEnMemoria } from '../datos/memoria'
import { contenidoDeEjemplo } from '../desarrollo/datosDePrueba'
import { crearTienda } from '../estado/tienda'
import { alArrancar, CLAVE_IDIOMA, delSistema, idiomaDe, tocaElegirIdioma, type Arranque } from './elegir'
import { idioma, ponerIdioma, tx } from './index'

afterEach(() => ponerIdioma('es'))

const HOY = '2026-12-23'
const NUEVO: Arranque = { elegido: null, sistema: 'en', deAntes: false }
const con = (ajustes: [string, string][], mas: Partial<Contenido> = {}): Contenido => ({ ...CONTENIDO_VACIO, ...mas, ajustes: new Map(ajustes) })
const lista = (t: ReturnType<typeof crearTienda>) => {
  const e = t.leer()
  if (e.clase !== 'lista') throw new Error(e.clase)
  return e
}

describe('qué idioma toca', () => {
  it('el del sistema', () => {
    expect(['es-ES', 'es_MX', 'ca', 'gl-ES', 'eu', 'en-GB', 'en', 'fr-FR', 'pt', undefined].map(delSistema)).toEqual(['es', 'es', 'es', 'es', 'es', 'en', 'en', 'en', 'en', 'es'])
  })
  it('se pregunta solo la primera vez, y a quien ya tenía algo nunca', () => {
    expect(tocaElegirIdioma(con([]))).toBe(true)
    expect(tocaElegirIdioma(con([[CLAVE_IDIOMA, 'en']]))).toBe(false)
    expect(tocaElegirIdioma(con([[CLAVE_IDIOMA, 'xx']]))).toBe(true)
    expect(tocaElegirIdioma(con([[CLAVE_BIENVENIDA, HECHA]]))).toBe(false)
    expect(tocaElegirIdioma(con([], contenidoDeEjemplo('normal', HOY)))).toBe(false)
  })
  it('quien actualiza sigue en español, aunque su sistema esté en inglés', () => {
    expect(idiomaDe(con([], contenidoDeEjemplo('normal', HOY)), NUEVO)).toBe('es')
    expect(idiomaDe(con([[CLAVE_BIENVENIDA, HECHA]]), NUEVO)).toBe('es')
    expect(alArrancar({ ...NUEVO, deAntes: true })).toBe('es')
  })
  it('quien empieza ve propuesto el de su sistema', () => expect([idiomaDe(con([]), NUEVO), idiomaDe(con([]), { ...NUEVO, sistema: 'es' }), alArrancar(NUEVO)]).toEqual(['en', 'es', 'en']))
})

/** Una app de mentira: importar cambia todo por lo de la copia, ajustes incluidos. */
async function abrir(ajustes: [string, string][], arranque: Arranque = { elegido: null, sistema: 'es', deAntes: true }) {
  let datos = crearDatosEnMemoria(con(ajustes, contenidoDeEjemplo('normal', HOY)))
  const fachada = new Proxy({} as Datos, { get: (_, k) => Reflect.get(datos, k) as unknown })
  const tienda = crearTienda(fachada, arranque)
  await tienda.recargar()
  return { tienda, traer: (copia: [string, string][]) => tienda.hacer(() => { datos = crearDatosEnMemoria(con(copia, contenidoDeEjemplo('ano', HOY))); return Promise.resolve() }) }
}

describe('cambiar de idioma', () => {
  it('es al instante, se guarda y no toca nada más', async () => {
    const { tienda } = await abrir([['cumpleanos', '12-17']])
    const antes = lista(tienda)
    const vistos: string[] = []
    tienda.suscribir(() => vistos.push(tx.secciones.ajustes))
    tienda.ajustar(CLAVE_IDIOMA, 'en')
    expect([idioma, vistos[0]]).toEqual(['en', 'Settings'])
    await tienda.recargar()
    const { ajustes, ...resto } = lista(tienda)
    const { ajustes: ajustesAntes, ...restoAntes } = antes
    expect(resto).toEqual(restoAntes)
    expect(new Map([...ajustes].filter(([c]) => c !== CLAVE_IDIOMA))).toEqual(ajustesAntes)
    tienda.ajustar(CLAVE_IDIOMA, 'es')
    expect([idioma, tx.secciones.ajustes]).toEqual(['es', 'Ajustes'])
    await tienda.recargar()
    expect({ ...lista(tienda), ajustes: 0 }).toEqual({ ...antes, ajustes: 0 })
  })
  it('una copia trae su idioma', async () => {
    const { tienda, traer } = await abrir([])
    await traer([[CLAVE_IDIOMA, 'en']])
    expect([idioma, lista(tienda).ajustes.get(CLAVE_IDIOMA)]).toEqual(['en', 'en'])
  })
  it('una copia de antes de que hubiera idiomas deja el que estaba', async () => {
    const { tienda, traer } = await abrir([[CLAVE_IDIOMA, 'en']])
    await traer([[CLAVE_BIENVENIDA, HECHA]])
    expect([idioma, lista(tienda).ajustes.get(CLAVE_IDIOMA)]).toEqual(['en', 'en'])
    const otra = await abrir([])
    await otra.traer([[CLAVE_BIENVENIDA, HECHA]])
    expect([idioma, lista(otra.tienda).ajustes.has(CLAVE_IDIOMA)]).toEqual(['es', false])
  })
})

it('a Rust se le dice el idioma antes de leer, y lo que ya hubiera fallado se vuelve a leer en el nuevo', async () => {
  const datos = crearDatosEnMemoria(con([[CLAVE_IDIOMA, 'en']], contenidoDeEjemplo('normal', HOY)))
  const cargar = datos.cargar.bind(datos)
  const pasos: string[] = []
  let suyo = 'es'
  datos.hablar = (i) => { pasos.push(`hablar ${i}`); suyo = i; return Promise.resolve() }
  datos.cargar = async () => { pasos.push('cargar'); const e = await cargar(); return e.clase === 'lista' ? { ...e, avisoCopia: suyo === 'en' ? 'Disk full' : 'Disco lleno' } : e }
  const tienda = crearTienda(datos)
  await tienda.recargar()
  expect(pasos).toEqual(['hablar es', 'cargar', 'hablar en', 'cargar'])
  expect(lista(tienda).avisoCopia).toBe('Disk full')
  tienda.ajustar(CLAVE_IDIOMA, 'es')
  await vi.waitFor(() => expect(lista(tienda).avisoCopia).toBe('Disco lleno'))
})
