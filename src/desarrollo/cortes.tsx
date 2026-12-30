/** Lo que mide `npm run cortes` dentro del navegador: textos que se cortan, se salen de su caja o se pisan. */
import { useSyncExternalStore, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { Aviso, AvisoGuardar } from '../componentes/Aviso'
import { ContextoApp, type Aviso as DatosAviso, type Contexto } from '../estado/contexto'
import { idioma as puesto, ponerIdioma, type Idioma } from '../idioma'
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
    if (!/[\p{L}\p{N}]/u.test(texto) || e.closest('.oculto, script, style, option, textarea, svg, .tema-miniatura')) continue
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
          // Dentro de la primera caja aún puede cortarlo otra de más afuera.
          ladoLibre = lado <= 1 && (s.overflowX === 'hidden' || s.overflowX === 'clip')
        }
        if (altoLibre && s.overflowY !== 'visible') {
          const alto = Math.max(b.top - r.top, r.bottom - b.bottom)
          if (alto > 1 && (s.overflowY === 'hidden' || s.overflowY === 'clip')) apuntar('cortado por abajo', texto, a, alto)
          altoLibre = alto <= 1 && (s.overflowY === 'hidden' || s.overflowY === 'clip')
        }
        if (!enCaja && esCaja(a, s)) {
          enCaja = true
          if (ladoLibre && lado > 1) apuntar('se sale de su caja', texto, a, lado)
          else if (ladoLibre && a.matches('button, label') && Math.max(b.top - r.top, r.bottom - b.bottom) > 1) apuntar('se sale por arriba o por abajo', texto, a, Math.max(b.top - r.top, r.bottom - b.bottom))
        }
      }
      if (capa === raiz && (['absolute', 'fixed', 'sticky'].includes(s.position) || a.tagName === 'DIALOG')) capa = a
      if (s.position === 'fixed') {
        // Lo que flota no se puede desplazar: si no cabe de alto, no se lee.
        if (altoLibre && Math.max(r.bottom - innerHeight, -r.top) > 1) apuntar('queda fuera de la ventana', texto, a, Math.max(r.bottom - innerHeight, -r.top))
        break
      }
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
  // De arriba abajo: en cuanto uno empieza por debajo del otro, los demás también.
  puestos.sort((a, b) => a.r.top - b.r.top)
  for (const [i, a] of puestos.entries())
    for (let j = i + 1; j < puestos.length && puestos[j]!.r.top < a.r.bottom - 2; j++) {
      const b = puestos[j]!
      if (a.capa !== b.capa || a.e === b.e) continue
      const [x, y] = [Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)]
      if (x > 2 && y > 2) apuntar('se pisa', `${a.texto} | ${b.texto}`, b.e, x)
    }
  return { cortes, textos }
}

const pausa = () => new Promise<void>((listo) => requestAnimationFrame(() => setTimeout(listo, 0)))
/** Lo justo para que respondan los datos, que aquí están en memoria, y se vuelva a pintar. */
const respiro = async () => {
  // Con mensajes: los `setTimeout` seguidos esperan 4 ms cada uno, y aquí son miles.
  const { port1, port2 } = new MessageChannel()
  for (let i = 0; i < 4; i++) await new Promise((listo) => { port1.onmessage = listo; port2.postMessage(null) })
  port1.close()
}

/** Como `App`: lo que se pulsa cambia los datos, y lo que se avisa se ve. */
function Vivo({ contexto, avisos, children }: { contexto: Contexto; avisos: DatosAviso[]; children: ReactNode }) {
  const { tienda } = contexto
  const estado = useSyncExternalStore(tienda.suscribir, tienda.leer)
  const fallo = useSyncExternalStore(tienda.suscribir, tienda.leerAviso)
  return (
    <ContextoApp value={{ ...contexto, ...(estado.clase === 'lista' && estado), avisar: (a) => avisos.push(a) }}>
      {children}
      {fallo && <AvisoGuardar texto={fallo} alQuitar={() => undefined} />}
    </ContextoApp>
  )
}

const PULSABLES = 'button:not(:disabled), summary, a[href], input:is([type="checkbox"], [type="radio"]):not(:disabled)'
/** Lo que enseña algo al pasar por encima: los días señalados del calendario y las gráficas. */
const MIRABLES = '.mes-cal [data-fecha], .semana-cal [data-dia], figure svg g, .ano-rejilla > :nth-child(23n), .mes-rejilla > :nth-child(3n)'
const CAMPOS = 'input:not([type]), input[type="text"], input[type="search"], textarea'
const ESCRITO: Readonly<Record<Idioma, string>> = { es: 'Cena mañana 21:00', en: 'Dinner tomorrow 21:00' }
const visible = (e: Element) => e.checkVisibility({ visibilityProperty: true })
/** Con un diálogo delante, lo de detrás ni se pulsa ni se mira. */
const delante = (): ParentNode => [...document.querySelectorAll('dialog:modal')].at(-1) ?? document
const sinCifras = (t: string) => t.replace(/\d+/g, '#')

/** Lo que se repite por datos: ahí un botón es el del sitio que ocupa, y basta con los de unos pocos. */
const REPETIDOS = 'li, tr, .ano-rejilla, .mes-rejilla, .ano-meses, .dia-cal, .semana-cal-todo, .columna-cal'

/** Cada botón se pulsa una vez por título: el mismo en otro paso o en otro diálogo es otro. */
function claveDe(e: Element, relleno: boolean): string {
  // Con el formulario ya escrito, los botones hacen otra cosa: guardan en vez de quejarse.
  const fin = relleno && e.tagName === 'BUTTON' && e.closest('form, dialog') ? ' | relleno' : ''
  const titulo = e.closest('dialog, section, main, aside')?.querySelector('h1, h2, h3')?.textContent ?? ''
  const fila = e.closest(REPETIDOS)
  if (!fila) return sinCifras(`${titulo} | ${e.tagName} ${e.getAttribute('aria-label') ?? (e.closest('label') ?? e).textContent}${fin}`)
  const suyos = [...fila.querySelectorAll(PULSABLES)]
  const [filas, deCada] = fila.tagName === 'LI' ? [3, suyos.length] : [1, 3]
  return `${sinCifras(titulo)} | ${camino(fila)} ${Math.min([...fila.parentElement!.children].indexOf(fila), filas)} | ${nombreDe(e)} ${Math.min(suyos.indexOf(e), deCada)}/${Math.min(suyos.length, 9)}${fin}`
}

/** Los globos salen junto a lo que se mira o se pulsa, así que tiene que verse. */
async function ponerALaVista(e: Element): Promise<void> {
  const antes = scrollY
  e.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  // El aviso de que se ha desplazado llega más tarde, y los quita.
  if (scrollY !== antes) await pausa()
}

/** Escribe en los campos vacíos, como quien rellena el formulario. */
function rellenar(idioma: Idioma): boolean {
  let alguno = false
  for (const c of document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(CAMPOS)) {
    if (c.value || c.disabled || !visible(c)) continue
    const clase = c instanceof HTMLInputElement ? HTMLInputElement : HTMLTextAreaElement
    Object.getOwnPropertyDescriptor(clase.prototype, 'value')!.set!.call(c, c.inputMode === 'decimal' || c.inputMode === 'numeric' ? '12' : ESCRITO[idioma])
    flushSync(() => c.dispatchEvent(new Event('input', { bubbles: true })))
    alguno = true
  }
  return alguno
}

/** En una pantalla ya montada, pulsa todo lo que aún no se ha pulsado en esta pasada, y lo que vaya saliendo. */
async function desplegar(idioma: Idioma, hechos: Set<string>, avisos: DatosAviso[], medir: (que: string) => void, volver: () => Promise<void>): Promise<void> {
  let antes = document.body.innerHTML
  let relleno = false
  const conocidos = new Set<Element>(document.querySelectorAll(PULSABLES))
  const medirSiCambia = async (que: string) => {
    await respiro()
    const ahora = document.body.innerHTML
    if (ahora !== antes) medir(que)
    antes = ahora
  }
  for (const e of delante().querySelectorAll(MIRABLES)) {
    if (!e.isConnected) continue
    await ponerALaVista(e)
    e.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }))
    await medirSiCambia('al mirar')
    e.dispatchEvent(new PointerEvent('pointerout', { bubbles: true }))
  }
  for (;;) {
      const quedan = [...delante().querySelectorAll(PULSABLES)].filter((e) => visible(e) && !hechos.has(claveDe(e, relleno)))
    // Primero lo recién salido: lo de antes seguirá ahí, y esto puede plegarse.
    const e = quedan.find((x) => !conocidos.has(x)) ?? quedan[0]
    if (!e) {
      if (relleno || !rellenar(idioma)) return
      relleno = true
      await medirSiCambia('relleno')
      continue
    }
    for (const x of quedan) conocidos.add(x)
    const clave = claveDe(e, relleno)
    hechos.add(clave)
    if (e.matches('[data-mantener]')) await ponerALaVista(e)
    ;(e as HTMLElement).click()
    await medirSiCambia(clave)
    for (const aviso of avisos.splice(0)) {
      const caja = document.createElement('div')
      document.body.append(caja)
      const raiz = createRoot(caja)
      flushSync(() => raiz.render(<Aviso aviso={aviso} alQuitar={() => undefined} />))
      medir(`aviso de ${clave}`)
      flushSync(() => raiz.unmount())
      caja.remove()
    }
    // Al elegir el otro idioma, o si se ha ido todo, se empieza de nuevo por donde iba.
    if (puesto !== idioma || !document.querySelector(PULSABLES)) {
      ponerIdioma(idioma)
      relleno = false
      await volver()
      antes = document.body.innerHTML
    }
  }
}

/** El buscador de ciudades, sin salir a la red. */
const CIUDADES = { results: [{ id: 1, name: 'Santiago', admin1: 'Metropolitana de Santiago', admin2: 'Santiago', country: 'Chile', latitude: -33.4, longitude: -70.6 }, { id: 2, name: 'Santiago de Compostela', admin1: 'Galicia', admin2: 'Provincia da Coruña', country: 'España', latitude: 42.9, longitude: -8.5 }] }

/** Monta cada pantalla de verdad, con sus efectos y sus diálogos abiertos, y la mide: al abrirla y al pulsar cada cosa. */
export async function medirCortes(idioma: Idioma, estilo: IdEstilo, pulsando: boolean): Promise<{ cortes: Corte[]; textos: string[]; cuantas: number; pulsados: number }> {
  const html = document.documentElement
  html.dataset.estilo = estilo
  html.lang = idioma
  ponerIdioma(idioma)
  document.getElementById('raiz')?.remove()
  // Lo que se mide es dónde acaba cada cosa, no por dónde va.
  document.head.append(Object.assign(document.createElement('style'), { textContent: '*, ::before, ::after { transition: none !important; animation-duration: 0s !important; animation-delay: 0s !important; }' }))
  window.fetch = () => Promise.resolve(new Response(JSON.stringify(CIUDADES)))
  const avisos: DatosAviso[] = []
  const vivo = (contexto: Contexto, que: ReactNode) => <Vivo contexto={contexto} avisos={avisos}>{que}</Vivo>
  const todas = (await montadas('2026-12-23', estilo, [], vivo)).map((p) => ({ ...p, entera: true }))
  // Las fechas cambian de largo: Semana Santa, la feria, un miércoles de septiembre y el puente de diciembre.
  for (const dia of ['2026-04-02', '2026-08-15', '2026-09-09', '2026-12-08'])
    for (const p of await montadas(dia, estilo)) if (/^(hoy|mañana|calendario|calendario por semanas|dinero|hábitos)$/.test(p.nombre)) todas.push({ ...p, nombre: `${p.nombre}, ${dia}`, entera: false })
  const cortes: Corte[] = []
  const textos = new Set<string>()
  const hechos = new Set<string>()
  for (const { nombre, nodo, entera } of todas) {
    const caja = document.createElement('div')
    document.body.append(caja)
    let raiz: Root
    const medir = (que: string) => {
      const visto = mirar(que ? `${nombre} → ${que}` : nombre, document.body)
      cortes.push(...visto.cortes)
      for (const t of visto.textos) textos.add(t)
    }
    const montar = async () => {
      raiz = createRoot(caja)
      flushSync(() => raiz.render(nodo))
      await document.fonts.ready
      await pausa()
      await pausa()
    }
    const quitar = () => flushSync(() => raiz.unmount())
    await montar()
    medir('')
    if (entera && pulsando) await desplegar(idioma, hechos, avisos, medir, async () => { quitar(); await montar() })
    quitar()
    caja.remove()
    document.querySelectorAll('.se-va').forEach((x) => x.remove())
  }
  return { cortes, textos: [...textos], cuantas: todas.length, pulsados: hechos.size }
}
