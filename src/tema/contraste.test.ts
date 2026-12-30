import { beforeAll, describe, expect, it, vi } from 'vitest'
import { contraste, Hoja, leerHtml, recorrer, Vista, type Color, type Estado, type Nodo } from '../desarrollo/cascada'
import { COLORES, ESTILOS } from './temas'

/** Con esto puesto, todo lo que empieza cerrado empieza abierto: lo plegado, lo que se organiza, los botones ocupados. */
const opciones = vi.hoisted(() => ({ abierto: false }))
vi.mock('react', async (original) => {
  const react = await original<typeof import('react')>()
  const otro = (x: unknown) => (!opciones.abierto ? x : x === false ? true : x === 0 ? 1280 : x === 'ano' ? 'mes' : x)
  return {
    ...react,
    useState: (x: unknown) => react.useState(() => otro(typeof x === 'function' ? (x as () => unknown)() : x)),
    useSyncExternalStore: (_: unknown, leer: () => unknown) => leer(),
  }
})
// Los fuegos se pintan en un lienzo: aquí no hay, y no son texto ni control.
vi.mock('../fuego/Fuego', () => ({ Fuego: () => null }))
vi.mock('../fuego/FuegoAnimado', () => ({ FuegoAnimado: () => null }))
vi.mock('../fuego/FuegosDePrueba', () => ({ FuegosDePrueba: () => null }))

// Los mismos archivos y en el mismo orden que carga la app.
const FUENTES = import.meta.glob<string>('../estilos/*.css', { query: '?raw', import: 'default', eager: true })
const PRINCIPAL = Object.values(import.meta.glob<string>('../main.tsx', { query: '?raw', import: 'default', eager: true }))[0]!
const ORDEN = [...PRINCIPAL.matchAll(/^import '\.\/estilos\/([\w-]+\.css)'/gm)].map((m) => m[1]!)
const FORMAS = ORDEN.map((f) => FUENTES[`../estilos/${f}`]!).join('\n')
const paletaDe = (id: string) => new Map([...FUENTES['../estilos/colores.css']!.split(`[data-colores='${id}'] {`)[1]!.split('}')[0]!.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!]))

const PULSABLES = new Set(['button', 'a', 'input', 'textarea', 'label'])
/** Los controles que solo se reconocen por su contorno: sin él no hay nada que ver. */
const esCajaVacia = (n: Nodo) =>
  (n.etiqueta === 'input' && !['radio', 'file', 'range'].includes(n.atributos.type ?? '') && !n.padre!.clases.has('opcion')) || n.etiqueta === 'textarea' || n.clases.has('casilla') || n.clases.has('tema-miniatura') || (n.etiqueta === 'span' && !!n.padre?.clases.has('opcion'))
const esDibujo = (n: Nodo) => n.etiqueta === 'svg' && (['icono', 'marca-clase', 'marca-recaida', 'escala-dibujo', 'estrella', 'trofeo'].some((c) => n.clases.has(c)) || !!n.padre?.padre?.clases.has('escala'))
/** Los números grandes dibujados son texto. */
const esCifra = (n: Nodo) => n.etiqueta === 'svg' && !n.clases.size && n.atributos.role === 'img' && /^[\d\s.,:€-]+$/.test(n.atributos['aria-label'] ?? '')
const FORMA = new Set(['path', 'rect', 'circle', 'line', 'polyline', 'ellipse'])
const MARCAS = /^(data-|aria-(pressed|current|selected|checked|expanded)|disabled|checked|type|scope)/

const firma = (n: Nodo): string => {
  const suyo = `${n.etiqueta}.${[...n.clases].join('.')}${Object.entries(n.atributos).filter(([a]) => MARCAS.test(a) && a !== 'data-dia' && a !== 'data-i').map(([a, v]) => `[${a}=${v}]`).join('')}${/--color:[^;]+/.exec(n.atributos.style ?? '')?.[0] ?? ''}`
  // Lo que va detrás de un control cambia según esté marcado o no: sin esto solo se mediría la primera opción de cada grupo.
  const anterior = n.padre?.hijos[n.padre.hijos.indexOf(n) - 1]
  const tras = anterior?.etiqueta === 'input' ? `{tras ${'checked' in anterior.atributos ? 'marcado' : 'sin marcar'}}` : ''
  return n.padre ? `${firma(n.padre)} > ${suyo}${tras}` : ''
}
const nombre = (n: Nodo): string => { const partes = firma(n).split(' > ').map((p) => p.replace(/--color:.*$/, '')); return partes.slice(-3).join(' > ') }

interface Caso { nodo: Nodo; pulsable: Nodo | null; estados: [string, Estado][] }

const casos: Caso[] = []
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }))
  vi.stubGlobal('innerHeight', 800)
  vi.stubGlobal('innerWidth', 1280)
  vi.stubGlobal('scrollY', 0)
  vi.stubGlobal('document', { fonts: { status: 'loaded' }, hidden: true, documentElement: {}, createElement: () => ({ getContext: () => null }) })
  const { pantallas } = await import('../desarrollo/pantallas')
  const vistos = new Set<string>()
  for (const abierto of [false, true]) {
    opciones.abierto = abierto
    for (const { html } of await pantallas('2026-12-23')) {
      // El estilo se pone luego: el árbol vale para todos.
      const raiz = leerHtml(html, {})
      const estados = new Map<Nodo | null, [string, Estado][]>([[null, [['normal', {}]]]])
      for (const nodo of recorrer(raiz)) {
        if (!nodo.texto.trim() && !esDibujo(nodo) && !esCifra(nodo) && !esCajaVacia(nodo) && !PULSABLES.has(nodo.etiqueta)) continue
        const f = firma(nodo)
        if (vistos.has(f)) continue
        vistos.add(f)
        let pulsable: Nodo | null = nodo
        while (pulsable && !(PULSABLES.has(pulsable.etiqueta) && !(pulsable.etiqueta === 'input' && pulsable.padre?.etiqueta === 'label' && !pulsable.padre.clases.has('campo')) && !pulsable.clases.has('campo'))) pulsable = pulsable.padre
        if (!estados.has(pulsable)) {
          const e = pulsable!
          const campo = e.etiqueta === 'label' ? recorrer(e).find((h) => h.etiqueta === 'input') ?? e : e
          const dentro = new Set(recorrer(e))
          for (let p = e.padre; p; p = p.padre) dentro.add(p)
          estados.set(e, [['normal', {}], ['encima', { encima: dentro }], ['pulsado', { encima: dentro, pulsado: dentro }], ['foco', { foco: campo }], ...(['a'].includes(e.etiqueta) ? [] : [['apagado', { apagado: campo }] as [string, Estado]])])
        }
        casos.push({ nodo, pulsable, estados: estados.get(pulsable)! })
      }
    }
  }
  opciones.abierto = false
}, 60_000)

function pobres(estilo: string): Map<string, string> {
  const hoja = new Hoja(FORMAS.replace(/\[data-colores='\w+'\] \{[^}]*\}/g, ''))
  const fallos = new Map<string, string>()
  for (const c of COLORES) {
    const paleta = paletaDe(c.id)
    const guardadas = new WeakMap<Estado, Map<Nodo, Vista>>()
    const ver = (n: Nodo, e: Estado): Vista => {
      let m = guardadas.get(e)
      if (!m) guardadas.set(e, (m = new Map<Nodo, Vista>()))
      let v = m.get(n)
      if (!v) {
        if (!n.padre) { n.atributos['data-estilo'] = estilo; n.atributos['data-colores'] = c.id }
        m.set(n, (v = new Vista(n, n.padre && ver(n.padre, e), hoja, e, '', paleta)))
      }
      return v
    }
    const pedir = (minimo: number, que: string, n: Nodo, estado: string, a: Color, b: Color) => {
      const r = contraste(a, b)
      if (r < minimo) { const clave = `${que}, ${estado}: ${nombre(n)}`; const dicho = `${r.toFixed(2)} < ${minimo} con ${c.id}`; if (!fallos.has(clave)) fallos.set(clave, dicho) }
    }
    for (const { nodo: n, pulsable, estados } of casos) {
      for (const [estado, e] of estados) {
        const v = ver(n, e)
        if (v.oculto || n.clases.has('oculto') || n.padre?.clases.has('oculto')) continue
        // Al mantener pulsado, la barra y su tinte pasan por detrás de lo que hay en el botón: se tiene que leer encima.
        const barra = pulsable?.atributos['data-fase'] === 'llena' && !('disabled' in pulsable.atributos) ? recorrer(pulsable).filter((h) => h.clases.has('mantener-tinte') || h.clases.has('mantener-barra')).map((h) => ver(h, e).fondo) : []
        if (barra.length) {
          const [tinte, raya] = barra as [Color, Color]
          const boton = ver(pulsable!, e)
          const debajo = JSON.stringify(v.fondo) === JSON.stringify(boton.fondo) ? tinte : v.fondo
          if (n === pulsable) { conBarra.add(`${estilo} ${c.id}`); pedir(3, 'barra', n, estado, raya, boton.fondo); pedir(3, 'barra sobre su tinte', n, estado, raya, tinte) }
          if (n.texto.trim()) pedir(4.5, 'texto sobre la barra', n, estado, v.visto(v.color), debajo)
          if (n.clases.has('casilla')) {
            const mejor = [...v.contornos('box-shadow', 'border', 'outline').map((x) => v.visto(x, tinte)), v.visto(v.fondo)].sort((a, b) => contraste(b, tinte) - contraste(a, tinte))[0]!
            pedir(3, 'casilla sobre la barra', n, estado, mejor, tinte)
          }
        }
        if (n.texto.trim() && FORMA.has(n.etiqueta) === false) {
          const tinta = ['text', 'tspan'].includes(n.etiqueta) ? v.relleno : v.color
          pedir(4.5, 'texto', n, estado, v.visto(tinta), v.visto(v.fondo))
        }
        if ((n.etiqueta === 'input' && ['text', 'date', 'search', ''].includes(n.atributos.type ?? '')) || n.etiqueta === 'textarea') {
          pedir(4.5, 'lo escrito', n, estado, v.visto(v.color), v.visto(v.fondo))
          if (n.atributos.placeholder) { const p = new Vista(n, v, hoja, e, 'placeholder'); pedir(4.5, 'ejemplo', n, estado, p.visto(p.color, v.fondo), v.visto(v.fondo)) }
        }
        if (esDibujo(n) || esCifra(n)) {
          const formas = recorrer(n).filter((h) => FORMA.has(h.etiqueta)).map((h) => ver(h, e)).filter((f) => !f.oculto)
          const mejor = formas.flatMap((f) => [f.relleno, f.trazo].filter((x) => x[3] > 0).map((x) => f.visto(x, v.fondo))).sort((a, b) => contraste(b, v.fondo) - contraste(a, v.fondo))[0]
          if (mejor) pedir(esCifra(n) ? 4.5 : 3, esCifra(n) ? 'cifra' : 'icono', n, estado, mejor, v.visto(v.fondo))
        }
        if (esCajaVacia(n) && !(n.clases.has('casilla') && n.padre?.atributos['data-estado'] && n.padre.atributos['data-estado'] !== 'pendiente' && n.padre.atributos['data-estado'] !== 'fallo')) {
          const fuera = v.padre!.fondo
          const mejor = [...v.contornos('box-shadow', 'border', 'outline').map((x) => v.visto(x, fuera)), v.visto(v.fondo)].sort((a, b) => contraste(b, fuera) - contraste(a, fuera))[0]!
          pedir(3, 'contorno', n, estado, mejor, fuera)
        }
        if (estado === 'foco' && n === pulsable) {
          const rayas = recorrer(n).map((h) => ver(h, e)).filter((h) => !h.oculto || h.nodo.etiqueta === 'input').flatMap((h) => {
            const dentro = parseFloat(h.valor('outline-offset') ?? '0') < 0
            const fondo = dentro ? h.fondo : (h.padre?.fondo ?? h.fondo)
            return h.contornos('outline', 'outline-color').map((x) => [encimaDe(x), fondo] as const)
          })
          const mejor = rayas.sort((a, b) => contraste(b[0], b[1]) - contraste(a[0], a[1]))[0]
          if (!mejor) fallos.set(`foco sin raya: ${nombre(n)}`, c.id)
          else pedir(3, 'raya del foco', n, estado, mejor[0], mejor[1])
        }
      }
    }
  }
  return fallos
}
/** En qué combinaciones se ha mirado la barra de mantener pulsado. */
const conBarra = new Set<string>()
const encimaDe = (c: Color): Color => [c[0], c[1], c[2], 1]

describe('todo se lee y se reconoce, en cualquier estado', () => {
  it('se miran de verdad las pantallas', () => {
    expect(casos.length).toBeGreaterThan(400)
    expect(ORDEN).toContain('controles.css')
  })
  it.each(ESTILOS.map((e) => e.id))(`estilo «%s» con los ${COLORES.length} colores`, (estilo) => {
    expect(Object.fromEntries(pobres(estilo))).toEqual({})
    expect([...conBarra].filter((x) => x.startsWith(estilo))).toHaveLength(COLORES.length)
  }, 60_000)
})
