import { expect, it } from 'vitest'
import CSS from '../estilos/colores.css?raw'
import { hex, mezclar, type Rgb } from '../paisaje/rejilla'
import { COLORES, ESTILOS, temaDe } from './temas'

const ARCHIVOS = Object.keys(import.meta.glob('../estilos/estilo-*.css', { query: '?raw' }))
const paleta = (id: string): Record<string, string> =>
  Object.fromEntries([...CSS.split(`[data-colores='${id}'] {`)[1]!.split('}')[0]!.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1]!, m[2]!]))
const luz = (c: Rgb) => c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i]!, 0)
const contraste = (a: Rgb, b: Rgb) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p) as [number, number]; return (x + 0.05) / (y + 0.05) }
const HABITOS = ['coral', 'ambar', 'lima', 'menta', 'cielo', 'azul', 'rosa', 'arena']

it('cada color y cada estilo del selector existe, y no sobra ninguno', () => {
  expect([...CSS.matchAll(/^\[data-colores='(\w+)'\]/gm)].map((m) => m[1])).toEqual(COLORES.map((c) => c.id))
  expect(ARCHIVOS.map((f) => f.slice('../estilos/estilo-'.length, -4)).sort()).toEqual(ESTILOS.map((e) => e.id).sort())
  const claves = Object.keys(paleta('brasa'))
  for (const c of COLORES) expect(Object.keys(paleta(c.id)), c.id).toEqual(claves)
})

it.each(COLORES.map((c) => c.id))('se lee todo con los colores «%s»', (id) => {
  const p = paleta(id)
  const c = (n: string) => hex(p[n]!)
  const pobres: string[] = []
  const pide = (minimo: number, que: string, a: Rgb, b: Rgb) => { const r = contraste(a, b); if (r < minimo) pobres.push(`${que}: ${r.toFixed(2)} < ${minimo}`) }
  const FONDOS = ['fondo', 'fondo-2', 'fondo-alto', 'fondo-pausa']
  for (const f of FONDOS) {
    pide(7, `texto en ${f}`, c('texto'), c(f))
    pide(4.5, `texto suave en ${f}`, c('texto-suave'), c(f))
  }
  for (const f of ['fondo', 'fondo-2', 'fondo-alto']) for (const n of ['acento', 'peligro', 'pausa']) pide(n === 'acento' && f !== 'fondo' ? 3 : 4.5, `${n} en ${f}`, c(n), c(f))
  pide(4.5, 'pausa en su fondo', c('pausa'), c('fondo-pausa'))
  for (const n of ['acento', 'peligro', ...HABITOS.map((h) => `h-${h}`)]) pide(4.5, `texto sobre ${n}`, c('sobre-acento'), c(n))
  for (const h of HABITOS) {
    // Casillas, barras y figuras; y el visto, que es del color del fondo.
    for (const f of ['fondo', 'fondo-2', 'fondo-alto']) pide(3, `${h} en ${f}`, c(`h-${h}`), c(f))
    // Las etiquetas del calendario y las del mapa.
    for (const parte of [0.24, 0.3, 0.4]) pide(4.5, `texto en etiqueta ${h} al ${parte}`, c('texto'), mezclar(c('fondo'), c(`h-${h}`), parte))
    pide(3.5, `hora en etiqueta ${h}`, c('texto-suave'), mezclar(c('fondo'), c(`h-${h}`), 0.3))
  }
  // Los tonos del año y del mes.
  for (const parte of [0.28, 0.46]) pide(4.5, `número en tono ${parte}`, c('texto'), mezclar(c('fondo'), c('acento'), parte))
  pide(4.5, 'número en tono 0.8', c('sobre-acento'), mezclar(c('fondo'), c('acento'), 0.8))
  pide(1.8, 'línea', c('linea'), c('fondo'))
  pide(4.5, 'placa del logo', c('logo-fondo'), c('fondo'))
  expect(pobres).toEqual([])
})

it('ningún color suelto: todos salen de la paleta', () => {
  const HOJAS = import.meta.glob<string>('../estilos/*.css', { query: '?raw', import: 'default', eager: true })
  const PANTALLAS = import.meta.glob<string>(['../**/*.tsx', '!../desarrollo/**'], { query: '?raw', import: 'default', eager: true })
  const suelto = /#[0-9a-f]{3,8}\b(?![\w-]*['"]?\))|\brgba?\(|\bhsla?\(|:\s*(?:white|black|red|gray|grey)\b/gi
  const hallados = Object.entries({ ...HOJAS, ...PANTALLAS }).filter(([f]) => !f.endsWith('/colores.css')).flatMap(([f, texto]) => [...texto.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(suelto)].map((m) => `${f}: ${m[0]}`))
  expect(hallados).toEqual([])
})

it('un estilo de los que se quitaron pasa a Píxel sin errores', () => {
  for (const viejo of ['cuaderno', 'ventanas', 'cartel', 'mosaico', 'terminal']) expect(temaDe(new Map([['colores', 'vino'], ['estilo', viejo]]))).toEqual({ colores: 'vino', estilo: 'pixel' })
})

it('sin ajuste, o con uno que no existe, se ve como siempre', () => {
  expect(temaDe(new Map())).toEqual({ colores: 'brasa', estilo: 'pixel' })
  expect(temaDe(new Map([['colores', 'cal'], ['estilo', 'barroco']]))).toEqual({ colores: 'cal', estilo: 'pixel' })
})
