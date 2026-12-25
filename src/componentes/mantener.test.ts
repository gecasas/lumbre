import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { crearDatosEnMemoria } from '../datos/memoria'
import { crearTienda } from '../estado/tienda'
import { contenidoDeEjemplo } from '../desarrollo/datosDePrueba'
import { alCelebrar } from '../paisaje/celebraciones'
import { marcarPaso } from '../objetivos/celebrar'
import { esElUltimo } from '../objetivos/progreso'
import { crearMantener, MANTENER, SENTIR, type Fase } from './mantener'

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

/** Un botón de 100 × 40 con todo lo que le llega del navegador. */
function boton(empieza: number | null = 1000) {
  const ventana = new EventTarget()
  let dura = empieza
  const [alLlenar, alPulsar, alPista] = [vi.fn(() => { dura = null }), vi.fn(), vi.fn()]
  const fases: [Fase, number][] = []
  const m = crearMantener({ ventana, dura: () => dura, alCambiar: (f, p) => fases.push([f, Math.round(p * 100) / 100]), alLlenar, alPulsar, alPista })
  const mandar = (tipo: string, datos: object = {}) => {
    const e = Object.assign(new Event(tipo, { cancelable: true }), datos)
    ventana.dispatchEvent(e)
    return e
  }
  const tecla = (key: string, repeat = false) => {
    const e = { key, repeat, ctrlKey: false, altKey: false, metaKey: false, preventDefault: vi.fn() }
    m.alTeclear(e)
    return e
  }
  return {
    m, ventana, alLlenar, alPulsar, alPista, fases, mandar, tecla,
    bajar: (mas: object = {}) => m.alBajar({ button: 0, isPrimary: true, currentTarget: { getBoundingClientRect: () => ({ left: 0, right: 100, top: 0, bottom: 40 }) }, ...mas }),
    /** Como el navegador: al soltar, el clic llega detrás. */
    subir: () => { mandar('pointerup'); m.alClic({ detail: 1 }) },
    clic: (detail = 1) => m.alClic({ detail }),
    fase: () => fases.at(-1)?.[0] ?? 'quieta',
    otraVez: (ms: number | null) => { dura = ms },
  }
}
const pasan = (ms: number) => vi.advanceTimersByTime(ms)

describe('mantener pulsado', () => {
  it('se registra justo al llenarse, sin esperar a que se suelte', () => {
    const b = boton()
    b.bajar()
    pasan(999)
    expect(b.alLlenar).not.toHaveBeenCalled()
    pasan(1)
    expect(b.alLlenar).toHaveBeenCalledTimes(1)
    expect(b.fase()).toBe('hecha')
    pasan(SENTIR.golpe)
    expect(b.fase()).toBe('quieta')
  })

  it('una sola vez aunque se siga pulsando, y el clic de soltar no lo deshace', () => {
    const b = boton()
    b.bajar()
    pasan(30_000)
    b.clic()
    b.subir()
    expect([b.alLlenar.mock.calls.length, b.alPulsar.mock.calls.length, b.alPista.mock.calls.length]).toEqual([1, 0, 0])
    // El siguiente clic, ya del usuario, sí.
    pasan(100)
    b.clic()
    expect(b.alPulsar).toHaveBeenCalledTimes(1)
  })

  it('si aparece otro paso en el mismo botón, no se llena solo: hay que volver a apretar', () => {
    const b = boton()
    b.bajar()
    pasan(1000)
    b.otraVez(1000)
    pasan(5000)
    b.subir()
    pasan(5000)
    expect(b.alLlenar).toHaveBeenCalledTimes(1)
    b.bajar()
    pasan(1000)
    expect(b.alLlenar).toHaveBeenCalledTimes(2)
  })

  it('soltar a mitad vacía la barra desde donde iba, no registra nada y la siguiente empieza de cero', () => {
    const b = boton()
    b.bajar()
    pasan(700)
    b.subir()
    expect(b.fases.at(-1)).toEqual(['vacia', 0.7])
    pasan(100)
    b.bajar()
    pasan(999)
    expect(b.alLlenar).not.toHaveBeenCalled()
    pasan(1)
    expect(b.alLlenar).toHaveBeenCalledTimes(1)
    expect([b.alPista.mock.calls.length, b.alPulsar.mock.calls.length]).toEqual([0, 0])
  })

  it('un clic corto solo enseña la pista', () => {
    const b = boton()
    b.bajar()
    pasan(80)
    b.subir()
    pasan(5000)
    expect([b.alPista.mock.calls.length, b.alLlenar.mock.calls.length, b.alPulsar.mock.calls.length]).toEqual([1, 0, 0])
    expect(b.fase()).toBe('quieta')
  })

  it.each([
    ['el puntero sale del botón', (b: ReturnType<typeof boton>) => b.mandar('pointermove', { clientX: 101, clientY: 20 })],
    ['se pulsa Escape', (b: ReturnType<typeof boton>) => b.mandar('keydown', { key: 'Escape' })],
    ['la ventana pierde el foco', (b: ReturnType<typeof boton>) => b.mandar('blur')],
    ['la ventana deja de verse', (b: ReturnType<typeof boton>) => b.mandar('visibilitychange')],
    ['la página se desplaza', (b: ReturnType<typeof boton>) => b.mandar('scroll')],
    ['el sistema se queda el puntero', (b: ReturnType<typeof boton>) => b.mandar('pointercancel')],
    ['el botón desaparece', (b: ReturnType<typeof boton>) => b.m.quitar()],
  ])('se cancela si %s, y volver no lo retoma', (_, cortar) => {
    const b = boton()
    b.bajar()
    pasan(600)
    cortar(b)
    b.mandar('pointermove', { clientX: 50, clientY: 20 })
    pasan(5000)
    b.subir()
    pasan(5000)
    expect([b.alLlenar.mock.calls.length, b.alPista.mock.calls.length, b.alPulsar.mock.calls.length]).toEqual([0, 0, 0])
  })

  it('moverse dentro no cancela, ni que otro elemento pierda el foco', () => {
    const b = boton()
    const escuchar = vi.spyOn(b.ventana, 'addEventListener')
    b.bajar()
    b.mandar('pointermove', { clientX: 100, clientY: 0 })
    // Al apretar con el ratón, el foco cambia de sitio y ese `blur` pasa por la ventana con otro destino.
    const oido = escuchar.mock.calls.find(([cual]) => cual === 'blur')![1] as (e: object) => void
    oido({ target: {} })
    expect(b.fase()).toBe('llena')
    oido({ target: b.ventana })
    expect(b.fase()).toBe('vacia')
  })

  it('el botón derecho y los demás dedos no aprietan', () => {
    const b = boton()
    b.bajar({ button: 2 })
    b.bajar({ isPrimary: false })
    pasan(5000)
    expect(b.fases).toEqual([])
  })

  it.each([' ', 'Enter'])('con la tecla «%s» funciona igual', (key) => {
    const b = boton()
    expect(b.tecla(key).preventDefault).toHaveBeenCalled()
    pasan(500)
    b.tecla(key, true)
    pasan(500)
    expect(b.alLlenar).toHaveBeenCalledTimes(1)
    // Sigue apretada: las repeticiones ni registran otra vez ni pulsan «Deshacer».
    for (let i = 0; i < 20; i++) { expect(b.tecla(key, true).preventDefault).toHaveBeenCalled(); pasan(30) }
    expect(b.mandar('keyup', { key }).defaultPrevented).toBe(true)
    expect([b.alLlenar.mock.calls.length, b.alPulsar.mock.calls.length]).toEqual([1, 0])
  })

  it('con el teclado también se suelta a mitad, se da la pista y se cancela al irse el foco', () => {
    const b = boton()
    b.tecla('Enter')
    pasan(100)
    b.mandar('keyup', { key: 'Enter' })
    expect(b.alPista).toHaveBeenCalledTimes(1)
    b.tecla(' ')
    pasan(600)
    b.mandar('keyup', { key: 'Shift' })
    expect(b.fase()).toBe('llena')
    b.mandar('focusin')
    pasan(5000)
    expect(b.alLlenar).not.toHaveBeenCalled()
  })

  it('una tecla y el ratón a la vez no registran dos veces', () => {
    const b = boton()
    b.tecla('Enter')
    pasan(500)
    b.bajar()
    pasan(5000)
    b.mandar('keyup', { key: 'Enter' })
    b.subir()
    expect(b.alLlenar).toHaveBeenCalledTimes(1)
  })

  it('cuando no hay nada que aguantar es un botón normal', () => {
    const b = boton(null)
    b.bajar()
    b.subir()
    expect(b.tecla('Enter').preventDefault).not.toHaveBeenCalled()
    b.clic(0)
    expect([b.alPulsar.mock.calls.length, b.fases.length]).toEqual([2, 0])
  })

  it('un clic de lector de pantalla da la pista', () => {
    const b = boton()
    b.clic(0)
    expect([b.alPista.mock.calls.length, b.alLlenar.mock.calls.length]).toEqual([1, 0])
  })
})

it('los tiempos: la caída y el objetivo entero cuestan el doble que un paso', () => {
  expect(MANTENER).toEqual({ caida: 2000, paso: 1000, objetivo: 2000 })
  const pasos = [{ id: 1, texto: 'a', hecho: '2026-12-01' }, { id: 2, texto: 'b', hecho: null }, { id: 3, texto: 'c', hecho: null }]
  expect(esElUltimo(pasos, 2)).toBe(false)
  expect(esElUltimo(pasos.map((p) => (p.id === 3 ? { ...p, hecho: '2026-12-02' } : p)), 2)).toBe(true)
})

it('un paso mantenido se guarda y se celebra una vez; soltado a mitad, ninguna', async () => {
  const datos = crearDatosEnMemoria(contenidoDeEjemplo('ano', '2026-12-23'))
  const tienda = crearTienda(datos)
  await tienda.recargar()
  const guardar = vi.spyOn(datos, 'marcarPaso')
  const fiestas = vi.fn()
  const callar = alCelebrar(fiestas)
  const leer = () => { const e = tienda.leer(); if (e.clase !== 'lista') throw new Error('sin datos'); return e.objetivos }
  const { id } = leer()[0]!.pasos.find((p) => p.hecho === null)!
  const b = boton()
  b.alLlenar.mockImplementation(() => marcarPaso(tienda, id, '2026-12-23'))
  b.bajar()
  pasan(900)
  b.subir()
  expect([guardar.mock.calls.length, fiestas.mock.calls.length]).toEqual([0, 0])
  b.bajar()
  pasan(1000)
  expect(leer()[0]!.pasos.find((p) => p.id === id)!.hecho).toBe('2026-12-23')
  pasan(9000)
  b.subir()
  expect([guardar.mock.calls.length, fiestas.mock.calls.length]).toEqual([1, 1])
  callar()
})
