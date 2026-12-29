/** Coger algo de una lista y llevarlo en la mano. Mientras dura no se pinta nada con React: se mueve la página. */
import { copiar, movimientoReducido } from './movimiento'
import { correr, puestoPara, type Sitio } from './ordenar'

const suelto = (e: Element): e is HTMLElement => e instanceof HTMLElement && e.dataset.orden !== undefined
export const hijosDe = (lista: HTMLElement): HTMLElement[] => [...lista.children].filter(suelto)

/** Dónde está cada uno dentro de la lista, sin contar lo que se esté moviendo. */
export function medir(lista: HTMLElement, hijos: readonly HTMLElement[]): Sitio[] {
  const dentro = hijos[0]?.offsetParent === lista
  const [x, y] = dentro ? [0, 0] : [lista.offsetLeft, lista.offsetTop]
  return hijos.map((h) => ({ x: h.offsetLeft - x, y: h.offsetTop - y, ancho: h.offsetWidth, alto: h.offsetHeight }))
}

/** Cada estilo tiene su peso: lo que tarda y cómo se mueve están en `estilos/ordenar.css`. */
function peso(lista: HTMLElement, que: 'aparta' | 'cae'): KeyframeAnimationOptions {
  const css = getComputedStyle(lista)
  return { duration: parseFloat(css.getPropertyValue(`--${que}`)) || 160, easing: css.getPropertyValue(`--${que}-curva`).trim() || 'ease-out' }
}

/**
 * Desde donde estaban hasta donde están. Se suma a lo que ya se estuviera moviendo, así que un cambio de idea a medias
 * no da tirones. Solo lo que se ve.
 */
export function apartar(lista: HTMLElement, antes: ReadonlyMap<HTMLElement, Sitio>, menos?: HTMLElement): void {
  if (movimientoReducido()) return
  const hijos = hijosDe(lista)
  const ahora = medir(lista, hijos)
  const { top } = lista.getBoundingClientRect()
  const seVe = (s: Sitio) => top + s.y + s.alto > -60 && top + s.y < innerHeight + 60
  const como = peso(lista, 'aparta')
  hijos.forEach((h, i) => {
    const [de, a] = [antes.get(h), ahora[i]!]
    if (!de || h === menos || (de.x === a.x && de.y === a.y) || !(seVe(de) || seVe(a))) return
    h.animate([{ transform: `translate(${de.x - a.x}px, ${de.y - a.y}px)` }, { transform: 'translate(0, 0)' }], { ...como, composite: 'add' })
  })
}

/** Lo que se desplaza al llegar al borde: el diálogo, si está dentro de uno, o la página. */
function marcoDe(e: HTMLElement): HTMLElement {
  for (let x = e.parentElement; x && x !== document.body; x = x.parentElement)
    if (x.scrollHeight > x.clientHeight && /auto|scroll/.test(getComputedStyle(x).overflowY)) return x
  return document.scrollingElement as HTMLElement
}

export interface Final { antesDe: number | null; trasDe: number | null }
interface Encargo {
  lista: HTMLElement
  cual: HTMLElement
  /** Por dónde se ha cogido. */
  x: number
  y: number
  /** Dónde está ya el puntero, si se ha movido desde entonces. */
  ahora?: readonly [number, number]
  /** Guarda el orden y lo pinta antes de volver. */
  alSoltar: (final: Final) => void
}

const numero = (e: Element | null | undefined): number | null => (e && suelto(e) ? Number(e.dataset.orden) : null)

export const hayAlgoEnLaMano = (): boolean => document.querySelector('.lamina') !== null

/** El que aún está cayendo, por si se coge otro antes de que acabe. */
let cayendo: (() => void) | null = null

/** Lo levanta. Devuelve lo que lo deja donde estaba, para cuando la pantalla se cierra a medias. */
export function coger({ lista, cual, x: x0, y: y0, ahora = [x0, y0], alSoltar }: Encargo): () => void {
  cayendo?.()
  const caja = cual.getBoundingClientRect()
  const [asidoX, asidoY] = [x0 - caja.left, y0 - caja.top]
  const vecino = cual.nextElementSibling
  const foco = cual.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null
  const marco = marcoDe(lista)
  const raiz = marco === document.scrollingElement

  let hijos = hijosDe(lista)
  let sitios = medir(lista, hijos)
  let cuantos = lista.childElementCount
  const origen = hijos.indexOf(cual)
  let hueco = origen
  let [x, y] = ahora
  let vivo = true
  let resto = 0

  // La mano es una lista igual, con uno solo: así la copia conserva el aspecto que tenía.
  const mano = lista.cloneNode(false) as HTMLElement
  mano.removeAttribute('id')
  delete mano.dataset.entra
  mano.classList.add('en-mano')
  mano.inert = true
  const copia = copiar(cual)
  delete copia.dataset.orden
  delete copia.dataset.nuevo
  copia.style.transformOrigin = `${asidoX}px ${asidoY}px`
  Object.assign(mano.style, { width: `${caja.width}px`, height: `${caja.height}px` })
  mano.append(copia)
  const donde = () => `translate(${x - asidoX}px, ${y - asidoY}px)`
  mano.style.transform = donde()
  // Tapa la página: lo de debajo no reacciona al puntero. Marcar la lista o la página haría recalcular cada fila.
  const lamina = document.createElement('div')
  lamina.className = 'lamina'
  lista.after(lamina, mano)
  cual.dataset.hueco = ''

  const llevar = (puesto: number, delante: Element | null) => {
    const antes = new Map(hijos.map((h, i) => [h, sitios[i]!]))
    lista.insertBefore(cual, delante)
    hijos = hijosDe(lista)
    sitios = medir(lista, hijos)
    hueco = puesto
    apartar(lista, antes, cual)
  }

  let ultima = performance.now()
  let turno = requestAnimationFrame(function cuadro(ahora) {
    turno = requestAnimationFrame(cuadro)
    if (!cual.isConnected) return dejar()
    const pasado = Math.min(50, ahora - ultima)
    ultima = ahora
    const [desde, hasta] = raiz ? [0, innerHeight] : [marco.getBoundingClientRect().top, marco.getBoundingClientRect().bottom]
    const v = correr(y, desde, hasta)
    // Coger algo que ya está junto al borde no mueve la página: hay que ir hacia él.
    if (v && Math.sign(v) === Math.sign(y - y0)) {
      resto += (v * pasado) / 1000
      const pixeles = Math.trunc(resto)
      resto -= pixeles
      marco.scrollBy({ top: pixeles, behavior: 'instant' })
    } else resto = 0
    mano.style.transform = donde()
    // Una lista larga entra por tandas, y puede llegar otra mientras tanto.
    if (lista.childElementCount !== cuantos) {
      cuantos = lista.childElementCount
      hijos = hijosDe(lista)
      sitios = medir(lista, hijos)
      hueco = hijos.indexOf(cual)
    }
    const l = lista.getBoundingClientRect()
    const puesto = puestoPara(sitios, hueco, x - asidoX - l.left, y - asidoY - l.top)
    if (puesto !== hueco) llevar(puesto, puesto > hueco ? hijos[puesto]!.nextElementSibling : hijos[puesto]!)
  })

  const callar = () => {
    vivo = false
    cancelAnimationFrame(turno)
    removeEventListener('pointermove', alMover)
    removeEventListener('pointerup', soltar)
    removeEventListener('pointercancel', cancelar)
    removeEventListener('keydown', alPulsar, true)
    removeEventListener('selectstart', noElegir)
    lamina.remove()
  }
  /** Cae hasta su hueco. Lo de verdad ya está guardado: esto solo se mira. */
  const caer = () => {
    const acabar = () => {
      cayendo = null
      mano.remove()
      delete cual.dataset.hueco
      if (movimientoReducido()) return
      cual.dataset.encaja = ''
      setTimeout(() => delete cual.dataset.encaja, 400)
    }
    foco?.focus({ preventScroll: true })
    if (movimientoReducido() || !cual.isConnected) return acabar()
    const fin = cual.getBoundingClientRect()
    mano.dataset.cae = ''
    const caida = mano.animate([{ transform: donde() }, { transform: `translate(${fin.left}px, ${fin.top}px)` }], { ...peso(lista, 'cae'), fill: 'forwards' })
    cayendo = () => { caida.onfinish = null; caida.cancel(); acabar() }
    caida.onfinish = acabar
  }
  const alSitio = () => lista.insertBefore(cual, vecino?.parentElement === lista ? vecino : null)
  const soltar = () => {
    callar()
    if (hueco !== origen && cual.isConnected) {
      const final = { antesDe: numero(cual.nextElementSibling), trasDe: numero(cual.previousElementSibling) }
      // React tiene que encontrar la página como la dejó. Todo ocurre antes de volver a pintar.
      alSitio()
      alSoltar(final)
    }
    caer()
  }
  const cancelar = () => {
    callar()
    if (hueco !== origen && cual.isConnected) llevar(origen, vecino?.parentElement === lista ? vecino : null)
    caer()
  }
  /** Sin despedida: la pantalla se va. */
  function dejar() {
    if (!vivo) return
    callar()
    if (cual.isConnected) alSitio()
    mano.remove()
    delete cual.dataset.hueco
  }
  function noElegir(e: Event) { e.preventDefault() }
  function alMover(e: PointerEvent) {
    // Se soltó fuera de la ventana.
    if (e.pointerType === 'mouse' && !e.buttons) return soltar()
    ;[x, y] = [e.clientX, e.clientY]
  }
  function alPulsar(e: KeyboardEvent) {
    if (e.key !== 'Escape') return
    // Que no cierre también el diálogo.
    e.preventDefault()
    e.stopPropagation()
    cancelar()
  }
  addEventListener('pointermove', alMover)
  addEventListener('pointerup', soltar)
  addEventListener('pointercancel', cancelar)
  addEventListener('keydown', alPulsar, true)
  addEventListener('selectstart', noElegir)
  return dejar
}
