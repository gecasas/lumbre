/** Que no quede español suelto en inglés ni al revés: en los textos, en los de Rust y en todas las pantallas. */
import ts from 'typescript'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { ponerIdioma, TEXTOS, type Idioma } from '.'
import { en } from './en'
import { es } from './es'

/** Todo lo que empieza cerrado, abierto: lo plegado también se lee. Lo mismo que en `contraste.test.ts`. */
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
vi.mock('../fuego/Fuego', () => ({ Fuego: () => null }))
vi.mock('../fuego/FuegoAnimado', () => ({ FuegoAnimado: () => null }))
vi.mock('../fuego/FuegosDePrueba', () => ({ FuegosDePrueba: () => null }))

const crudo = (g: Record<string, string>) => Object.values(g)
const [FUENTE_ES, FUENTE_EN] = [crudo(import.meta.glob<string>('./es.ts', { query: '?raw', import: 'default', eager: true }))[0]!, crudo(import.meta.glob<string>('./en.ts', { query: '?raw', import: 'default', eager: true }))[0]!]
const RUST = import.meta.glob<string>('../../src-tauri/src/**/*.rs', { query: '?raw', import: 'default', eager: true })
/** Los textos de un archivo tal y como están escritos, sin las claves ni las comparaciones. */
function escritos(fuente: string): string[] {
  const salen: string[] = []
  const mirar = (n: ts.Node): void => {
    const clave = ts.isPropertyAssignment(n.parent ?? n) && (n.parent as ts.PropertyAssignment).name === n
    const comparado = n.parent && ts.isBinaryExpression(n.parent) && n.parent.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken
    if ((ts.isStringLiteralLike(n) || ts.isTemplateHead(n) || ts.isTemplateMiddleOrTemplateTail(n)) && !clave && !comparado && !ts.isImportDeclaration(n.parent) && !ts.isLiteralTypeNode(n.parent)) salen.push(n.text)
    ts.forEachChild(n, mirar)
  }
  mirar(ts.createSourceFile('t.ts', fuente, ts.ScriptTarget.Latest, true))
  return salen.filter((t) => /\p{L}{2}/u.test(t) && !/^(es|en)$/.test(t))
}
/** Lo que hay escrito en los ejemplos hace de texto del usuario: no se traduce. */
const EJEMPLOS = crudo(import.meta.glob<string>(['../desarrollo/{datosDePrueba,listasDePrueba,googleDePrueba}.ts', '../desarrollo/pantallas.tsx'], { query: '?raw', import: 'default', eager: true })).flatMap(escritos).join('\0').replaceAll('\\n', '\n')
const deRust = (fuente: string) => [...fuente.replace(/^\s*\/\/.*$/gm, '').replace(/'"'|\br"[^"]*"/g, '').matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]!).filter((t) => /\p{L}{2}/u.test(t))

/** Nombres propios que en inglés conservan sus tildes o sus palabras. */
const PROPIOS = /Málaga|jábega|El Boquerón|La Biznaga|Don Chapapote|San Juan|El Caminito del Rey|El mal querer|café|Calle Granada|apartadas/g
const ESPANOL = /[áéíóúüñ¿¡«»]|(?<![\p{L}’])(el|la|los|las|un|una|unos|de|del|que|y|con|por|para|en|es|se|lo|tu|tus|al|más|sin|como|si|cuando|esta|este|hoy|día|días|nada|todo)(?!\p{L})/iu
const INGLES = /[“”]|\p{L}’(s|t|re|ll|ve|d)(?!\p{L})|(?<!\p{L})(the|and|of|with|your?|is|are|it|this|that|for|to|from|on|not|day|days|week|add|delete|save|today)(?!\p{L})/iu

describe('los textos escritos', () => {
  it.each([
    ['en.ts', () => escritos(FUENTE_EN)],
    ['en.rs', () => deRust(RUST['../../src-tauri/src/textos/en.rs']!)],
  ])('%s no tiene español', (_, textos) => {
    expect(textos().length).toBeGreaterThan(70)
    expect(textos().filter((t) => ESPANOL.test(t.replace(PROPIOS, '')))).toEqual([])
  })
  it.each([
    ['es.ts', () => escritos(FUENTE_ES)],
    ['es.rs', () => deRust(RUST['../../src-tauri/src/textos/es.rs']!)],
  ])('%s no tiene inglés', (_, textos) => {
    expect(textos().length).toBeGreaterThan(70)
    // El camino que se pega de Google es una dirección, y sus botones se llaman como los llama Google.
    expect(textos().filter((t) => INGLES.test(t.replace(/https?:\S+|basic\.ics|The Bear/g, '')))).toEqual([])
  })
  it('ningún mensaje de Rust se queda fuera de sus dos archivos', () => {
    const fuera = Object.entries(RUST).filter(([a]) => !/textos\/|pruebas/.test(a)).flatMap(([a, f]) => deRust(f.split('#[cfg(test)]')[0]!).filter((t) => /[áéíóúñ¿¡«]|\p{L}{3,} \p{Ll}{2,} \p{Ll}{2,}/u.test(t) && !/Lumbre de prueba|SELECT|INSERT|UPDATE|DELETE|PRAGMA|BEGIN|CREATE|WHERE|ORDER|FROM|VACUUM/.test(t)).map((t) => `${a}: ${t}`))
    expect(fuera).toEqual([])
  })
})

/** Dos textos con la misma forma: las listas miden lo mismo y ninguno se queda vacío en un solo idioma. */
function distintos(a: unknown, b: unknown, donde = ''): string[] {
  if (typeof a === 'string') return !a === !b ? [] : [`${donde}: vacío en uno`]
  if (typeof a === 'function' || typeof a !== 'object' || a === null) return []
  const [x, y] = [Object.entries(a), Object.entries(b as object)]
  if (x.length !== y.length) return [`${donde}: ${x.length} y ${y.length}`]
  return x.flatMap(([k, v]) => (k in (b as object) ? distintos(v, (b as Record<string, unknown>)[k], `${donde}.${k}`) : [`${donde}.${k}: falta`]))
}
it('los dos idiomas tienen lo mismo', () => { expect(distintos(es, en)).toEqual([]) })

it.each(['es', 'en'] as Idioma[])('las pistas del álbum en «%s» no dicen el nombre, y los cuentos caben en la ficha', (cual) => {
  for (const { titulo, cuento, pista } of Object.values(TEXTOS[cual].eventos)) {
    expect(cuento.length, titulo).toBeLessThan(155)
    expect(pista.toLowerCase()).not.toContain(titulo.toLowerCase().replace(/^(el|la|los|las|un|una|the|an?) /, ''))
  }
})

/** Lo que se escribe igual en los dos, como «No» o «Editorial». */
const IGUALES = new Set<string>()
{
  const mirar = (a: unknown, b: unknown): void => {
    if (typeof a === 'string') { if (a === b) IGUALES.add(a) }
    else if (a && typeof a === 'object') for (const [k, v] of Object.entries(a)) mirar(v, (b as Record<string, unknown>)[k])
  }
  mirar(es, en)
}
const suelto = (html: string): string[] => [
  ...[...html.replace(/<style[\s\S]*?<\/style>/g, '').matchAll(/>([^<]+)</g)].map((m) => m[1]!),
  ...[...html.matchAll(/ (?:aria-label|aria-description|aria-valuetext|title|placeholder|alt)="([^"]+)"/g)].map((m) => m[1]!),
].map((t) => t.replace(/&quot;/g, '"').replace(/&#x27;/g, '’').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim()).filter((t) => /\p{L}{2}/u.test(t))

/** Lo que está en los dos a propósito: la elección del idioma, y el crédito del tiempo. */
const EN_LOS_DOS = new Set([...Object.values(es.idioma), ...Object.values(en.idioma), 'Español', 'English', 'Open-Meteo'])
const delUsuario = (t: string) => EJEMPLOS.includes(t.replace(/ \d+$/, '')) || t.split(/\n(?:- )?| · /).every((l) => EJEMPLOS.includes(l) || /^x+$/.test(l))

describe('las pantallas', () => {
  const vistas: Record<Idioma, Map<string, Set<string>>> = { es: new Map(), en: new Map() }
  beforeAll(async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }))
    vi.stubGlobal('innerHeight', 800)
    vi.stubGlobal('innerWidth', 1280)
    vi.stubGlobal('scrollY', 0)
    vi.stubGlobal('document', { fonts: { status: 'loaded' }, hidden: true, documentElement: {}, createElement: () => ({ getContext: () => null }) })
    vi.spyOn(Math, 'random').mockReturnValue(0.4)
    const { pantallas } = await import('../desarrollo/pantallas')
    for (const cual of ['es', 'en'] as const) {
      ponerIdioma(cual)
      for (const abierto of [false, true]) {
        opciones.abierto = abierto
        for (const { nombre, html } of await pantallas('2026-12-23')) vistas[cual].set(nombre, new Set([...(vistas[cual].get(nombre) ?? []), ...suelto(html)]))
      }
    }
  }, 60_000)
  afterAll(() => { ponerIdioma('es') })

  it('lo que se lee igual en los dos idiomas lo ha escrito el usuario o es un nombre', () => {
    const repetidos = [...vistas.en].flatMap(([pantalla, textos]) => [...textos].filter((t) => vistas.es.get(pantalla)!.has(t) && !IGUALES.has(t) && !EN_LOS_DOS.has(t) && !delUsuario(t)).map((t) => `${pantalla}: ${t}`))
    expect(repetidos).toEqual([])
  })
})
