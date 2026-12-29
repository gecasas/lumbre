import { describe, expect, it } from 'vitest'
import { Hoja, leerHtml, recorrer, Vista } from '../desarrollo/cascada'
import { TIEMPOS } from '../paisaje/escena'
import { dragonDe } from '../paisaje/retratos'
import { TINTES } from '../paisaje/tintesDragon'
import { ESTILOS } from '../tema/temas'
import { buscarEventos } from './buscar'
import { dondeCabe, MARGEN } from './colocar'
import { FICHAS } from './fichas'
import { HUECOS, ladoEntero, medidaEn } from './medidas'
import { CLASIFICACION, RAREZAS } from './rareza'

const FUENTES = import.meta.glob<string>('../estilos/*.css', { query: '?raw', import: 'default', eager: true })
const PRINCIPAL = Object.values(import.meta.glob<string>('../main.tsx', { query: '?raw', import: 'default', eager: true }))[0]!
const FORMAS = [...PRINCIPAL.matchAll(/^import '\.\/estilos\/([\w-]+\.css)'/gm)].map((m) => FUENTES[`../estilos/${m[1]}`]!).join('\n')
const px = (v: string | null | undefined) => parseFloat(v ?? '0') || 0

/** La página de verdad, con las medidas que dicen las hojas de estilo. */
function medir(estilo: string, ventana: number) {
  const raiz = leerHtml('<main class="contenido contenido-seccion"><section class="album-grupo"><ul class="album"><li><button class="pieza"><span class="hueco hueco-album"></span></button></li></ul></section></main><dialog class="dialogo" open=""><div class="ficha-evento"><span class="hueco hueco-ficha"></span><section class="ficha-colores"><ul><li><span class="hueco hueco-color"></span></li></ul></section></div></dialog>', { 'data-estilo': estilo, 'data-colores': 'brasa' })
  const hoja = new Hoja(FORMAS, { ancho: ventana, alto: 820 })
  const vistas = new Map<unknown, Vista>()
  for (const n of recorrer(raiz)) vistas.set(n, new Vista(n, n.padre && vistas.get(n.padre)!, hoja, {}))
  const de = (clase: string) => [...vistas].find(([n]) => (n as { clases: Set<string> }).clases.has(clase))![1]
  const lados = (v: string | null | undefined) => { const p = (v ?? '0').replace(/var\(--margen\)/g, '24px').split(/\s+/).map(px); return [p[1] ?? p[0]!, p[3] ?? p[1] ?? p[0]!] as const }
  const contenido = de('contenido')
  const [d, i] = lados(contenido.valor('padding'))
  const dentro = Math.min(ventana, px(contenido.valor('max-width')) || Infinity) - d - i
  const rejilla = de('album')
  const minimo = px(/minmax\((\d+)px/.exec(rejilla.valor('grid-template-columns')!)![1])
  const hueco = (rejilla.valor('gap')!.split(' ').map(px)[1] ?? px(rejilla.valor('gap')))
  const columnas = Math.floor((dentro + hueco) / (minimo + hueco))
  return { columna: (dentro - hueco * (columnas - 1)) / columnas, columnas, minimo, alto: (clase: string) => px(de(clase).valor('height')) }
}

describe('las miniaturas caben en su hueco', () => {
  const casos = ESTILOS.flatMap(({ id }) => [720, 1920].flatMap((ventana) => [1, 1.25, 1.5].map((densidad) => [id, ventana, densidad] as const)))
  it.each(casos)('estilo %s, ventana de %i, escala %f', (estilo, ventana, densidad) => {
    // La ventana estrecha es la mínima de la app; la ancha, un monitor de 1920 a esa escala.
    const m = medir(estilo, ventana === 720 ? 720 : ventana / densidad)
    expect(m.columnas).toBeGreaterThanOrEqual(2)
    // El borde de abajo mide como mucho 3.
    for (const f of FICHAS) {
      const { ancho, alto, factor } = medidaEn(f.retrato, HUECOS.album, densidad)
      expect(Number.isInteger(factor) && factor >= 1, f.id).toBe(true)
      expect(ancho, `${f.id} se sale por los lados`).toBeLessThanOrEqual(m.columna - 12)
      expect(alto, `${f.id} se sale por arriba`).toBeLessThanOrEqual(m.alto('hueco-album') - 3 - 6)
      // Sin deformar: cada píxel del dibujo son los mismos de la pantalla a lo ancho y a lo alto.
      expect(ancho * densidad).toBeCloseTo(f.retrato.ancho * factor)
      expect(alto * densidad).toBeCloseTo(f.retrato.alto * factor)
      const grande = medidaEn(f.retrato, HUECOS.ficha, densidad)
      expect(grande.alto, f.id).toBeLessThanOrEqual(m.alto('hueco-ficha') - 12)
      expect(grande.ancho, f.id).toBeLessThanOrEqual(HUECOS.ficha.ancho)
      expect(Math.max(ancho / HUECOS.album.ancho, alto / HUECOS.album.alto), `${f.id} se queda diminuta`).toBeGreaterThan(0.35)
    }
    for (const t of TIEMPOS) {
      const { ancho, alto } = medidaEn(dragonDe(TINTES[t]), HUECOS.color, densidad)
      expect(ancho).toBeLessThanOrEqual(100)
      expect(alto).toBeLessThanOrEqual(m.alto('hueco-color'))
    }
  })
  it('un dibujo enorme encoge en vez de salirse, que es lo que le pasaba al dragón', () => {
    expect(medidaEn({ ancho: 150, alto: 48 }, HUECOS.album, 1)).toEqual({ ancho: 150, alto: 48, factor: 1 })
    expect(medidaEn({ ancho: 13, alto: 13 }, HUECOS.album, 1).factor).toBe(6)
  })
  it('los trofeos de píxel miden un número entero de píxeles', () => {
    for (const [lado, n] of [[21, 21], [82, 41]] as const) for (const d of [1, 1.25, 1.5]) expect(Number.isInteger(Number(((ladoEntero(lado, n, d) * d) / n).toFixed(6)))).toBe(true)
  })
})

describe('dónde sale el aviso', () => {
  it('arriba si está libre, y si no, debajo de lo que haya', () => {
    expect(dondeCabe(96, 500, [])).toBe(MARGEN)
    expect(dondeCabe(96, 500, [{ arriba: 12, abajo: 36 }])).toBe(48)
    expect(dondeCabe(96, 500, [{ arriba: 12, abajo: 36 }, { arriba: 100, abajo: 140 }])).toBe(152)
    expect(dondeCabe(96, 500, [{ arriba: 700, abajo: 760 }])).toBe(MARGEN)
  })
  it('sin sitio no tapa nada: no hay dónde', () => {
    expect(dondeCabe(96, 300, [{ arriba: 0, abajo: 90 }, { arriba: 120, abajo: 290 }])).toBeNull()
  })
})

describe('el buscador del panel', () => {
  const ids = (t: string) => RAREZAS.flatMap((r) => buscarEventos(t, r)).map((l) => l.ficha.id)
  it('sin texto están todos, en su trofeo', () => {
    for (const r of RAREZAS) expect(buscarEventos('', r).map((l) => l.ficha.id)).toEqual(CLASIFICACION[r])
  })
  it('sin tildes, por la variante o por el trofeo', () => {
    expect(ids('DRAGON')).toContain('dragon')
    expect(buscarEventos('dragón nieve', 'diamante')[0]!.variantes.map((v) => v.nombre)).toEqual(['con nieve'])
    expect(ids('rubi')).toEqual(CLASIFICACION.rubi)
    expect(ids('zzz')).toEqual([])
  })
})
