import { expect, it } from 'vitest'
import { claveBloque, type IdBloque } from '../hoy/bloques'
import { leerLinea } from '../hoy/pendientes'
import { malaga } from '../paisaje/malaga'
import { colocar, dondeBajar, type Rect } from './colocar'
import { pasosDelTour, textoSecreto } from './pasos'

const sin = (...ids: IdBloque[]) => new Map(ids.map((id) => [claveBloque(id), 'no']))
const base = { ajustes: new Map<string, string>(), ciudad: 'Lugo', hayHabitos: true, hayTarjetas: true }
const ids = (s: Partial<typeof base>) => pasosDelTour({ ...base, ...s }).map((p) => p.id)

it('son ocho pasos, en orden, y el último es el secreto', () => {
  expect(ids({})).toEqual(['cabecera', 'habitos', 'animo', 'tarjetas', 'pendientes', 'ano', 'menu', 'farola'])
  expect(pasosDelTour(base)[0]!.texto).toContain('Lugo')
})

it('lo oculto se salta, y lo vacío se explica o se salta', () => {
  expect(ids({ ajustes: sin('animo', 'pendientes') })).toEqual(['cabecera', 'habitos', 'tarjetas', 'ano', 'menu', 'farola'])
  expect(ids({ hayHabitos: false })).not.toContain('ano')
  expect(ids({ ajustes: sin('rueda', 'ano') })).not.toContain('ano')
  const texto = (s: Partial<typeof base>, id: string) => pasosDelTour({ ...base, ...s }).find((p) => p.id === id)!.texto
  expect(texto({ hayHabitos: false }, 'habitos')).toContain('Aquí estarán')
  expect(texto({ hayTarjetas: false }, 'tarjetas')).toContain('Aquí irá')
  expect(texto({ ajustes: sin('rueda') }, 'ano')).not.toContain('rueda')
  expect(texto({ ajustes: sin('ano') }, 'ano')).not.toContain('año')
})

it('cuenta lo que no se descubre solo: mantener pulsado, el estilo y los colores, y las fechas especiales', () => {
  for (const hayHabitos of [true, false]) {
    const texto = pasosDelTour({ ...base, hayHabitos }).map((p) => p.texto).join(' ')
    for (const dicho of ['mantén pulsado «He caído»', 'cada paso se completa manteniéndolo pulsado', 'el estilo y los colores', 'tu cumpleaños, tus vacaciones y las fiestas']) expect(texto).toContain(dicho)
  }
})

it('el ejemplo de Cuando pueda se entiende de verdad', () => {
  expect(leerLinea('dentista el jueves 16:30', '2026-12-25')).toMatchObject({ texto: 'dentista', fecha: '2026-12-31', hora: '16:30' })
})

it('cada texto tiene una o dos frases', () => {
  for (const s of [base, { ...base, hayHabitos: false, hayTarjetas: false }])
    for (const p of pasosDelTour(s)) if (p.texto) expect(p.texto.split(/[.?] /).length, p.texto).toBeLessThanOrEqual(2)
  for (const cabe of [true, false]) expect(textoSecreto(cabe).split('. ')).toHaveLength(2)
  expect(textoSecreto(false)).toContain('Ctrl, Mayús y F')
})

it('la tarjeta no se sale ni tapa lo iluminado, sea cual sea la zona y la ventana', () => {
  const pisa = (a: Rect, b: Rect) => a.x < b.x + b.ancho && b.x < a.x + a.ancho && a.y < b.y + b.alto && b.y < a.y + a.alto
  for (const [ancho, alto] of [[720, 560], [1280, 800], [1920, 1040]] as const)
    for (const t of [{ ancho: 450, alto: 170 }, { ancho: 450, alto: 225 }])
      for (const corte of ['principio', 'final'] as const)
        for (const [zx, zy, zw, zh] of [[24, 24, 48, 48], [0, 0, ancho, 400], [24, 428, ancho - 48, 90], [24, 100, ancho - 48, 1900], [24, -1500, ancho - 48, 1900], [ancho - 100, 120, 78, 174], [24, alto - 60, 300, 50]] as const) {
          const { hueco, x, y } = colocar({ x: zx, y: zy, ancho: zw, alto: zh }, { ancho, alto }, t, corte)
          const caso = `${ancho}×${alto}, ${t.alto}, ${corte}, ${[zx, zy, zw, zh].join()}`
          expect(x >= 0 && y >= 0 && x + t.ancho <= ancho && y + t.alto <= alto, caso).toBe(true)
          expect(pisa(hueco!, { x, y, ...t }), caso).toBe(false)
          expect(hueco!.alto, caso).toBeGreaterThan(40)
        }
  expect(colocar(null, { ancho: 1000, alto: 800 }, { ancho: 400, alto: 200 }, 'final')).toEqual({ hueco: null, x: 300, y: 300 })
})

it('baja lo justo: lo pequeño, centrado con su tarjeta; lo grande, por el principio o por el final', () => {
  const v = { ancho: 1280, alto: 800 }
  const t = { ancho: 450, alto: 170 }
  expect(dondeBajar(2000, 100, v, t, 'principio')).toBe(2000 - 9 - (800 - 118 - 15 - 170) / 2)
  expect(dondeBajar(2000, 900, v, t, 'principio')).toBe(1991)
  expect(dondeBajar(2000, 900, v, t, 'final')).toBe(2000 + 900 + 9 - 800)
})

it('la zona del faro es la que abre el panel, y si no cabe entera no se señala', () => {
  for (let ancho = 200; ancho <= 1000; ancho += 7) {
    const z = malaga.zonaSecreta(ancho)
    if (!z) continue
    expect(z.x >= 0 && z.x + z.ancho <= ancho).toBe(true)
    for (const [dx, dy] of [[1, 1], [13, 29], [25, 57]] as const) expect(malaga.esSecreto(z.x + dx, z.y + dy, ancho)).toBe(true)
  }
  expect([malaga.zonaSecreta(240), malaga.zonaSecreta(427) !== null, malaga.zonaSecreta(640) !== null]).toEqual([null, true, true])
})
