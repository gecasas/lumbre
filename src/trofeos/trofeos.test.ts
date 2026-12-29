import { describe, expect, it } from 'vitest'
import tabla from '../../docs/TROFEOS.md?raw'
import { CATALOGO } from '../paisaje/catalogo'
import { claveSalio, claveSorpresa, leerSalidas } from '../paisaje/cuando'
import { TIEMPOS, type EnEscena } from '../paisaje/escena'
import { crearMirada, MIRAR, VECES } from '../paisaje/mirada'
import { CLAVE_AVISAR, conAviso, porAvisar, sinAviso } from './avisos'
import { anotar, claveColor, coloresVistos, cuentaDe, FICHA, FICHAS, fichasDe, leerVisto } from './fichas'
import { CLASIFICACION, NOMBRE_RAREZA, RAREZAS } from './rareza'
import { senalesDe } from './reconocer'
import { TEXTOS } from './textos'

class Imagen {
  readonly data: Uint8ClampedArray
  constructor(readonly width: number, readonly height: number) { this.data = new Uint8ClampedArray(width * height * 4) }
}
Object.assign(globalThis, { ImageData: Imagen })

describe('clasificación', () => {
  const clasificados = RAREZAS.flatMap((r) => CLASIFICACION[r])
  it('todo evento tiene rareza, título, textos y miniatura, y no sobra ninguno', () => {
    for (const s of CATALOGO) expect(FICHA.has(s.id), s.id).toBe(true)
    expect(new Set(clasificados).size).toBe(clasificados.length)
    expect([...clasificados].sort()).toEqual(FICHAS.map((f) => f.id).sort())
    expect(Object.keys(TEXTOS).sort()).toEqual([...clasificados].sort())
    for (const f of FICHAS) {
      expect(f.titulo.trim().length, f.id).toBeGreaterThan(3)
      expect(f.cuento.length, f.id).toBeGreaterThan(20)
      expect(f.cuento.length, f.id).toBeLessThan(150)
      expect(f.pista.length, f.id).toBeGreaterThan(20)
      expect(f.retrato.filas.join('').replace(/[.\s]/g, '').length, `miniatura de ${f.id}`).toBeGreaterThan(20)
    }
  })
  it('es una pirámide: cuanto más raro, menos hay', () => {
    const cuantos = RAREZAS.map((r) => CLASIFICACION[r].length)
    cuantos.slice(1).forEach((n, i) => expect(n).toBeLessThan(cuantos[i]!))
    expect(cuantos.at(-1)).toBeLessThanOrEqual(5)
  })
  it('la tabla de docs dice lo mismo, con su motivo', () => {
    const filas = [...tabla.matchAll(/^\| `([\w.-]+)` \| ([^|]+) \| ([^|]+) \|.*\| ([^|]+) \|$/gm)].map((m) => ({ id: m[1]!, titulo: m[2]!.trim(), trofeo: m[3]!.trim(), motivo: m[4]!.trim() }))
    expect(filas.map((f) => f.id).sort()).toEqual([...clasificados].sort())
    for (const { id, titulo, trofeo, motivo } of filas) {
      const f = FICHA.get(id)!
      expect([titulo, trofeo], id).toEqual([f.titulo, NOMBRE_RAREZA[f.rareza]])
      expect(motivo.length, `motivo de ${id}`).toBeGreaterThan(10)
    }
  })
  it('las pistas no desvelan el nombre', () => {
    const palabras = (t: string) => t.toLowerCase().split(/[^a-záéíóúñü]+/).filter((p) => p.length > 5)
    for (const f of FICHAS) expect(palabras(f.pista).filter((p) => palabras(f.titulo).includes(p)), f.id).toEqual([])
  })
})

describe('lo que se consigue', () => {
  const pescador = CATALOGO.find((s) => s.id === 'pescador')!
  it('cada captura es una ficha, y volver con las manos vacías no da ninguna', () => {
    expect([0, 1, 2, 3].map((f) => fichasDe(pescador, f))).toEqual([['pescador'], ['pescador', 'pescador.bota'], ['pescador', 'pescador.pez'], ['pescador', 'pescador.dorado']])
    expect(fichasDe(CATALOGO.find((s) => s.id === 'tiburon')!, 0)).toEqual(['tiburon', 'pescador'])
  })
  it('el dragón es una ficha y guarda sus colores aparte', () => {
    expect(FICHAS.filter((f) => f.id.startsWith('dragon'))).toHaveLength(1)
    const visto = leerVisto(new Map([[claveSorpresa('dragon'), '3|2026-01-01T10:00|2026-05-01T10:00'], [claveSorpresa(claveColor('lluvia')), '1|2026-05-01T10:00|2026-05-01T10:00']]))
    expect(coloresVistos(visto)).toEqual(['lluvia'])
    expect(cuentaDe(visto)).toEqual({ hay: 1, de: FICHAS.length, completa: false })
    for (const t of TIEMPOS) expect(claveSorpresa(claveColor(t)).length).toBeLessThanOrEqual(60)
  })
  it('lo de todos los días cuenta una vez al día y lo grande, cada vez', () => {
    const antes = { veces: 2, primera: '2026-01-01T10:00', ultima: '2026-01-05T10:00' }
    const luego = new Date(2026, 0, 5, 19, 5)
    expect(anotar('pescador.bota', antes, luego)).toBeNull()
    expect(anotar('dragon', antes, luego)).toBe('3|2026-01-01T10:00|2026-01-05T19:05')
    expect(anotar('dragon.lluvia', undefined, luego)).toBe('1|2026-01-05T19:05|2026-01-05T19:05')
  })
  it('completar una categoría', () => {
    const visto = leerVisto(new Map(CLASIFICACION.rubi.map((id) => [claveSorpresa(id), '1|2026-01-01T10:00|2026-01-01T10:00'])))
    expect(cuentaDe(visto, 'rubi').completa).toBe(true)
    expect(cuentaDe(visto, 'oro')).toEqual({ hay: 0, de: CLASIFICACION.oro.length, completa: false })
  })
  it('salir sin verse cuenta para el reparto y no para el álbum', () => {
    const ajustes = new Map([[claveSalio('ovni'), '2026-03-01T22:00'], [claveSalio('dragon'), '2026-04-01T12:00'], [claveSorpresa('dragon'), '2|2026-01-01T10:00|2026-02-01T10:00'], [claveSalio('fenix'), 'x']])
    expect([...leerVisto(ajustes).keys()]).toEqual(['dragon'])
    expect(leerSalidas(ajustes).get('ovni')).toEqual({ veces: 0, primera: '2026-03-01T22:00', ultima: '2026-03-01T22:00' })
    expect(leerSalidas(ajustes).get('dragon')).toEqual({ veces: 2, primera: '2026-01-01T10:00', ultima: '2026-04-01T12:00' })
    expect(leerSalidas(ajustes).has('fenix')).toBe(false)
  })
})

describe('avisos', () => {
  const con = (v: string | null) => new Map(v === null ? [] : [[CLAVE_AVISAR, v]])
  it('salen en orden, sin repetirse, y lo que ya no existe no estorba', () => {
    let a = con(null)
    for (const id of ['gato', 'dragon', 'gato']) a = con(conAviso(a, id))
    expect(porAvisar(a)).toEqual(['gato', 'dragon'])
    expect(porAvisar(con('gato,inventado,ovni'))).toEqual(['gato', 'ovni'])
    expect(porAvisar(con(sinAviso(a, 'gato')))).toEqual(['dragon'])
    expect(sinAviso(con('dragon'), 'dragon')).toBeNull()
  })
})

describe('mirada', () => {
  const mirar = (m: ReturnType<typeof crearMirada>, desde: number, n: number, px: number) => Array.from({ length: n }, (_, i) => m.mirar(desde + i * MIRAR, px)).flat()
  it('hace falta verlo un rato, con bastante a la vista y no antes de tiempo', () => {
    const m = crearMirada([{ id: 'a', pixeles: 50, desde: 100 }])
    expect(m.falta(96)).toBe(false)
    expect(mirar(m, 0, 10, 80)).toEqual([])
    expect(mirar(m, 100, 10, 49)).toEqual([])
    expect(mirar(m, 140, VECES - 1, 80)).toEqual([])
    expect(mirar(m, 160, 3, 80)).toEqual(['a'])
    expect([m.falta(200), ...mirar(m, 200, 9, 80)]).toEqual([false])
  })
})

describe('cada evento se reconoce a tiempo', () => {
  const casos = CATALOGO.flatMap((s) => (s.formas ?? ['']).map((forma, i) => [`${s.id} ${forma}`.trim(), s, i] as const))
  it.each(casos)('%s', async (_, s, forma) => {
    const [{ malaga }, { calcularAmbiente }] = await Promise.all([import('../paisaje/malaga'), import('../paisaje/Paisaje')])
    const noche = ['ovni', 'foco', 'senal-biznaga', 'barco-fantasma', 'estrellas-fugaces', 'murcielagos', 'fuegos', 'feria', 'reyes', 'san-juan'].includes(s.id)
    for (const ancho of [427, 640]) {
      const escena = malaga.montar(ancho)
      escena.preparar(calcularAmbiente(new Date(2026, 6, 10, 0, noche ? 1400 : 780), 'despejado', { latitud: 36.72, longitud: -4.42 }))
      const e: EnEscena = { sorpresa: s, forma, semilla: 12345, t: 0, dura: Infinity }
      escena.actuar([e])
      const senales = senalesDe(s, forma)
      const m = crearMirada(senales)
      const cuando = new Map<string, number>()
      for (let t = MIRAR; t < e.dura && cuando.size < senales.length; t += MIRAR) {
        e.t = t
        e.medir = m.falta(t) ? [0, malaga.alto] : null
        e.aLaVista = 0
        if (!e.medir) continue
        escena.pintar({ putImageData: () => undefined } as never, 5000 + t)
        for (const id of m.mirar(t, e.aLaVista)) cuando.set(id, t)
      }
      expect([...cuando.keys()].sort(), `a ${ancho}`).toEqual(senales.map((x) => x.id).sort())
      for (const [id, t] of cuando) {
        expect(t, `${id} a ${ancho}: ni se adelanta`).toBeGreaterThanOrEqual(MIRAR * VECES)
        expect(t, `${id} a ${ancho}: ni llega tarde`).toBeLessThan(e.dura * 0.8)
      }
    }
  })
  it('lo que no cabe en la ventana no se da por visto', async () => {
    const [{ malaga }, { calcularAmbiente }] = await Promise.all([import('../paisaje/malaga'), import('../paisaje/Paisaje')])
    const ver = (id: string, ancho: number, filas: readonly [number, number]) => {
      const escena = malaga.montar(ancho)
      escena.preparar(calcularAmbiente(new Date(2026, 6, 10, 13), 'despejado', { latitud: 36.72, longitud: -4.42 }))
      const s = CATALOGO.find((x) => x.id === id)!
      const e: EnEscena = { sorpresa: s, forma: 0, semilla: 1, t: 0, dura: Infinity }
      escena.actuar([e])
      const m = crearMirada(senalesDe(s, 0))
      const vistos: string[] = []
      for (let t = MIRAR; t < e.dura; t += MIRAR) {
        e.t = t
        e.medir = filas
        escena.pintar({ putImageData: () => undefined } as never, t)
        vistos.push(...m.mirar(t, e.aLaVista ?? 0))
      }
      return vistos
    }
    expect(ver('cangrejo', 240, [0, malaga.alto])).toEqual([])
    expect(ver('cangrejo', 640, [0, malaga.alto])).toEqual(['cangrejo'])
    // Con la página bajada solo asoma el mar: el dragón pasa, pero no se ve.
    expect(ver('dragon', 640, [80, malaga.alto])).toEqual([])
    expect(ver('dragon', 640, [0, malaga.alto])).toEqual(['dragon'])
  })
})
