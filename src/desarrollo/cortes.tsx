/** Lo que mide `npm run cortes` dentro del navegador: textos que se cortan, se salen de su caja o se pisan. */
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { ponerIdioma, type Idioma } from '../idioma'
import type { IdEstilo } from '../tema/estilo'
import { montadas } from './pantallas'

export interface Corte { pantalla: string; que: string; texto: string; donde: string; px: number }
interface Caja { left: number; right: number; top: number; bottom: number }

const nombreDe = (e: Element) => e.tagName.toLowerCase() + [...e.classList].map((c) => `.${c}`).join('')
const camino = (e: Element) => [e.parentElement?.parentElement, e.parentElement, e].filter((x) => x && x !== document.body).map((x) => nombreDe(x!)).join(' > ')
const esCaja = (e: Element, s: CSSStyleDeclaration) => e.matches('button, label, a, input, dialog') || (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent') || parseFloat(s.borderRightWidth) > 0

function mirar(pantalla: string, raiz: HTMLElement): { cortes: Corte[]; textos: string[] } {
  const cortes: Corte[] = []
  const textos: string[] = []
  const puestos: { texto: string; e: Element; capa: Element; r: Caja }[] = []
  const estilos = new Map<Element, CSSStyleDeclaration>()
  const estilo = (e: Element) => { let s = estilos.get(e); if (!s) estilos.set(e, (s = getComputedStyle(e))); return s }
  const apuntar = (que: string, texto: string, e: Element, px: number) => cortes.push({ pantalla, que, texto, donde: camino(e), px: Math.round(px) })
  const ancho = document.documentElement.clientWidth
  if (document.documentElement.scrollWidth > ancho + 1) apuntar('la página se desplaza de lado', '', raiz, document.documentElement.scrollWidth - ancho)

  const nodos = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT)
  for (let n = nodos.nextNode(); n; n = nodos.nextNode()) {
    const texto = n.textContent!.trim()
    const e = n.parentElement!
    if (!/[\p{L}\p{N}]/u.test(texto) || e.closest('.oculto, style, option, textarea, svg, .tema-miniatura')) continue
    if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    const rango = document.createRange()
    rango.selectNodeContents(n)
    const rects = [...rango.getClientRects()].filter((r) => r.width > 0.5)
    if (!rects.length) continue
    textos.push(texto)
    // De alto cuenta la letra y no el renglón, que siempre sobra por arriba y por abajo.
    const r: Caja = { left: Math.min(...rects.map((x) => x.left)), right: Math.max(...rects.map((x) => x.right)), top: Math.min(...rects.map((x) => x.top + x.height * 0.25)), bottom: Math.max(...rects.map((x) => x.bottom - x.height * 0.25)) }
    let enCaja = false
    let [ladoLibre, altoLibre] = [true, true]
    let capa: Element = raiz
    for (let a: Element | null = e; a && a !== raiz.parentElement; a = a.parentElement) {
      const s = estilo(a)
      const b = a.getBoundingClientRect()
      const lado = Math.max(b.left - r.left, r.right - b.right)
      if (s.display !== 'inline' && s.display !== 'contents') {
        if (ladoLibre && s.overflowX !== 'visible') {
          if (lado > 1) apuntar(s.overflowX === 'hidden' || s.overflowX === 'clip' ? 'cortado' : 'hay que desplazar', texto, a, lado)
          ladoLibre = false
        }
        if (altoLibre && s.overflowY !== 'visible') {
          const alto = Math.max(b.top - r.top, r.bottom - b.bottom)
          if (alto > 1 && (s.overflowY === 'hidden' || s.overflowY === 'clip')) apuntar('cortado por abajo', texto, a, alto)
          altoLibre = false
        }
        if (!enCaja && esCaja(a, s)) {
          enCaja = true
          if (ladoLibre && lado > 1) apuntar('se sale de su caja', texto, a, lado)
          else if (ladoLibre && a.matches('button, label') && Math.max(b.top - r.top, r.bottom - b.bottom) > 1) apuntar('se sale por arriba o por abajo', texto, a, Math.max(b.top - r.top, r.bottom - b.bottom))
        }
      }
      if (capa === raiz && (['absolute', 'fixed', 'sticky'].includes(s.position) || a.tagName === 'DIALOG')) capa = a
      if (s.position === 'fixed') break
    }
    if (ladoLibre && (r.right > ancho + 1 || r.left < -1)) apuntar('se sale de la ventana', texto, e, Math.max(r.right - ancho, -r.left))
    for (const x of rects) puestos.push({ texto, e, capa, r: { left: x.left, right: x.right, top: x.top + x.height * 0.25, bottom: x.bottom - x.height * 0.25 } })
  }
  // La pista de un campo vacío no es un nodo de texto: se mide aparte.
  const regla = document.createElement('canvas').getContext('2d')!
  for (const campo of raiz.querySelectorAll<HTMLInputElement>('input[placeholder]')) {
    if (campo.value || !campo.checkVisibility()) continue
    const s = getComputedStyle(campo)
    regla.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`
    const sobra = regla.measureText(campo.placeholder).width - (campo.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight))
    textos.push(campo.placeholder)
    if (sobra > 1) apuntar('pista cortada', campo.placeholder, campo, sobra)
  }
  for (const [i, a] of puestos.entries())
    for (const b of puestos.slice(i + 1)) {
      if (a.capa !== b.capa || a.e === b.e) continue
      const [x, y] = [Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)]
      if (x > 2 && y > 2) apuntar('se pisa', `${a.texto} | ${b.texto}`, b.e, x)
    }
  return { cortes, textos }
}

const pausa = () => new Promise<void>((listo) => requestAnimationFrame(() => setTimeout(listo, 0)))

/** Monta cada pantalla de verdad, con sus efectos y sus diálogos abiertos, y la mide. */
export async function medirCortes(idioma: Idioma, estilo: IdEstilo): Promise<{ cortes: Corte[]; textos: string[]; cuantas: number }> {
  const html = document.documentElement
  html.dataset.estilo = estilo
  html.lang = idioma
  ponerIdioma(idioma)
  document.getElementById('raiz')?.remove()
  const todas = await montadas('2026-12-23', estilo)
  // Las fechas cambian de largo: Semana Santa, la feria, un miércoles de septiembre y el puente de diciembre.
  for (const dia of ['2026-04-02', '2026-08-15', '2026-09-09', '2026-12-08'])
    for (const p of await montadas(dia, estilo)) if (/^(hoy|mañana|calendario|calendario por semanas|dinero|hábitos)$/.test(p.nombre)) todas.push({ ...p, nombre: `${p.nombre}, ${dia}` })
  const [cortes, textos]: [Corte[], string[]] = [[], []]
  for (const { nombre, nodo } of todas) {
    const caja = document.createElement('div')
    document.body.append(caja)
    const raiz = createRoot(caja)
    flushSync(() => raiz.render(nodo))
    await document.fonts.ready
    await pausa()
    await pausa()
    const visto = mirar(nombre, caja)
    cortes.push(...visto.cortes)
    textos.push(...visto.textos)
    flushSync(() => raiz.unmount())
    caja.remove()
    document.querySelectorAll('.se-va').forEach((x) => x.remove())
  }
  return { cortes, textos, cuantas: todas.length }
}
