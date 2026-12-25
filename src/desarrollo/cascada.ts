/**
 * Una cascada CSS pequeña, solo para los tests: dice de qué color queda cada elemento sin abrir un navegador.
 * Entiende lo que usa Lumbre. Con lo que no entiende falla, para que el test no se salte nada en silencio.
 */
export interface Nodo {
  etiqueta: string
  atributos: Record<string, string>
  clases: ReadonlySet<string>
  padre: Nodo | null
  hijos: Nodo[]
  texto: string
}

const VACIAS = new Set(['input', 'br', 'img', 'link', 'meta', 'hr'])
const ENTIDADES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': "'" }

/** El HTML que escribe React: siempre bien cerrado. */
export function leerHtml(html: string, raiz: Record<string, string>): Nodo {
  const crear = (etiqueta: string, atributos: Record<string, string>, padre: Nodo | null): Nodo => ({ etiqueta, atributos, clases: new Set((atributos.class ?? '').split(/\s+/).filter(Boolean)), padre, hijos: [], texto: '' })
  const html0 = crear('html', raiz, null)
  const cuerpo = crear('body', {}, html0)
  html0.hijos.push(cuerpo)
  let actual = cuerpo
  for (const [, cierra, etiqueta, resto, texto] of html.matchAll(/<(\/)?([a-zA-Z][\w-]*)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*\/?>|([^<]+)/g)) {
    if (texto !== undefined) actual.texto += texto
    else if (cierra) actual = actual.padre!
    else {
      const atributos = Object.fromEntries([...resto!.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map((m) => [m[1]!, (m[2] ?? '').replace(/&[^;]+;/g, (x) => ENTIDADES[x] ?? x)]))
      const n = crear(etiqueta!.toLowerCase(), atributos, actual)
      actual.hijos.push(n)
      if (!VACIAS.has(n.etiqueta)) actual = n
    }
  }
  return html0
}
export const recorrer = (n: Nodo): Nodo[] => [n, ...n.hijos.flatMap(recorrer)]

/** En qué estado están los elementos que se miran. */
export interface Estado {
  encima?: ReadonlySet<Nodo>
  pulsado?: ReadonlySet<Nodo>
  foco?: Nodo | null
  apagado?: Nodo | null
}

type Prueba = (n: Nodo, e: Estado) => boolean
interface Compuesto { prueba: Prueba; union: string; clase: string | null }
interface Selector { partes: Compuesto[]; peso: number; pseudo: string }
interface Regla { selector: Selector; declaraciones: [string, string, boolean][]; orden: number }

const sinFuera = (texto: string, separador: string): string[] => {
  const trozos: string[] = []
  let [hondo, desde] = [0, 0]
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]!
    if (c === '(' || c === '[') hondo++
    else if (c === ')' || c === ']') hondo--
    else if (c === separador && hondo === 0) {
      trozos.push(texto.slice(desde, i))
      desde = i + 1
    }
  }
  return [...trozos, texto.slice(desde)].map((t) => t.trim()).filter(Boolean)
}

const apagable = (n: Nodo) => ['button', 'input', 'textarea', 'select'].includes(n.etiqueta)
const estaApagado = (n: Nodo, e: Estado) => apagable(n) && (e.apagado === n || 'disabled' in n.atributos)
const enesimo = (formula: string, i: number): boolean => {
  if (formula === 'odd') return i % 2 === 1
  if (formula === 'even') return i % 2 === 0
  const m = /^([+-]?\d*)n(?:\s*([+-])\s*(\d+))?$/.exec(formula.trim())
  if (!m) return i === Number(formula)
  const a = m[1] === '' || m[1] === '+' ? 1 : m[1] === '-' ? -1 : Number(m[1])
  const b = m[3] ? Number(m[2]! + m[3]) : 0
  return a === 0 ? i === b : (i - b) / a >= 0 && Number.isInteger((i - b) / a)
}
/** Los que dependen de cosas que aquí no pasan. */
const NUNCA = new Set(['-webkit-autofill', 'modal', 'popover-open', 'indeterminate', 'placeholder-shown'])

function compuesto(texto: string): { prueba: Prueba; peso: number; pseudo: string; clase: string | null } {
  const pruebas: Prueba[] = []
  let [peso, pseudo, resto] = [0, '', texto]
  let clase: string | null = null
  while (resto) {
    let m: RegExpExecArray | null
    if ((m = /^\*/.exec(resto))) { /* cualquiera */ }
    else if ((m = /^::([\w-]+)(\([^)]*\))?/.exec(resto))) { pseudo = m[1]!; peso += 1 }
    else if ((m = /^([a-zA-Z][\w-]*)/.exec(resto))) { const t = m[1]!.toLowerCase(); peso += 1; pruebas.push((n) => n.etiqueta === t) }
    else if ((m = /^\.([\w-]+)/.exec(resto))) { const c = m[1]!; clase = c; peso += 100; pruebas.push((n) => n.clases.has(c)) }
    else if ((m = /^\[([\w-]+)(?:([*^$~]?=)(?:'([^']*)'|"([^"]*)"|([^\]]*)))?\]/.exec(resto))) {
      const [, nombre, signo, a, b, c] = m
      const valor = a ?? b ?? c ?? ''
      peso += 100
      pruebas.push((n) => {
        const v = n.atributos[nombre!]
        if (v === undefined) return false
        return !signo || (signo === '=' ? v === valor : signo === '*=' ? v.includes(valor) : signo === '^=' ? v.startsWith(valor) : signo === '$=' ? v.endsWith(valor) : v.split(/\s+/).includes(valor))
      })
    } else if ((m = /^:([\w-]+)/.exec(resto))) {
      const nombre = m[1]!
      let dentro = ''
      if (resto[m[0].length] === '(') {
        let [i, hondo] = [m[0].length, 0]
        do { if (resto[i] === '(') hondo++; if (resto[i] === ')') hondo--; i++ } while (hondo)
        dentro = resto.slice(m[0].length + 1, i - 1)
        m = Object.assign([resto.slice(0, i)], { index: 0, input: resto }) as unknown as RegExpExecArray
      }
      if (nombre === 'is' || nombre === 'not' || nombre === 'where') {
        const varios = sinFuera(dentro, ',').map(selector)
        peso += nombre === 'where' ? 0 : Math.max(...varios.map((s) => s.peso))
        pruebas.push((n, e) => varios.some((s) => coincide(s, n, e)) === (nombre !== 'not'))
      } else if (nombre === 'has') {
        const varios = sinFuera(dentro, ',').map(selector)
        peso += Math.max(...varios.map((s) => s.peso))
        pruebas.push((n, e) => recorrer(n).slice(1).some((h) => varios.some((s) => coincide(s, h, e))))
      } else {
        peso += 100
        const hermanos = (n: Nodo) => n.padre?.hijos ?? [n]
        const p: Prueba | null =
          nombre === 'hover' ? (n, e) => e.encima?.has(n) ?? false
          : nombre === 'active' ? (n, e) => e.pulsado?.has(n) ?? false
          : nombre === 'focus-visible' || nombre === 'focus' ? (n, e) => e.foco === n
          : nombre === 'focus-within' ? (n, e) => { for (let x = e.foco ?? null; x; x = x.padre) if (x === n) return true; return false }
          : nombre === 'enabled' ? (n, e) => apagable(n) && !estaApagado(n, e)
          : nombre === 'disabled' ? estaApagado
          : nombre === 'checked' ? (n) => 'checked' in n.atributos
          : nombre === 'root' ? (n) => !n.padre
          : nombre === 'host' ? () => false
          : nombre === 'empty' ? (n) => !n.hijos.length && !n.texto
          : nombre === 'first-child' ? (n) => hermanos(n)[0] === n
          : nombre === 'last-child' ? (n) => hermanos(n).at(-1) === n
          : nombre === 'only-child' ? (n) => hermanos(n).length === 1
          : nombre === 'first-of-type' ? (n) => hermanos(n).find((h) => h.etiqueta === n.etiqueta) === n
          : nombre === 'last-of-type' ? (n) => hermanos(n).filter((h) => h.etiqueta === n.etiqueta).at(-1) === n
          : nombre === 'nth-child' ? (n) => enesimo(dentro, hermanos(n).indexOf(n) + 1)
          : nombre === 'nth-last-child' ? (n) => enesimo(dentro, hermanos(n).length - hermanos(n).indexOf(n))
          : NUNCA.has(nombre) ? () => false
          : null
        if (!p) throw new Error(`Selector sin entender: :${nombre}`)
        pruebas.push(p)
      }
    } else throw new Error(`Selector sin entender: ${resto}`)
    resto = resto.slice(m[0].length)
  }
  return { prueba: (n, e) => pruebas.every((p) => p(n, e)), peso, pseudo, clase }
}

const vistos = new Map<string, Selector>()
function selector(texto: string): Selector {
  const ya = vistos.get(texto)
  if (ya) return ya
  const partes: Compuesto[] = []
  let [peso, pseudo, trozo, hondo, union] = [0, '', '', 0, '']
  const cerrar = () => {
    if (!trozo) return
    const c = compuesto(trozo)
    partes.push({ prueba: c.prueba, union: union || ' ', clase: c.clase })
    peso += c.peso
    pseudo = c.pseudo
    trozo = ''
    union = ''
  }
  for (const c of texto) {
    if (c === '(' || c === '[') hondo++
    if (c === ')' || c === ']') hondo--
    if (hondo === 0 && /[\s>+~]/.test(c)) {
      cerrar()
      if (c.trim()) union = c
    } else trozo += c
  }
  cerrar()
  const s = { partes, peso, pseudo }
  vistos.set(texto, s)
  return s
}
function coincide(s: Selector, n: Nodo, e: Estado, i = s.partes.length - 1): boolean {
  if (!s.partes[i]!.prueba(n, e)) return false
  if (i === 0) return true
  const { union } = s.partes[i]!
  if (union === '>') return !!n.padre && coincide(s, n.padre, e, i - 1)
  if (union === ' ') { for (let p = n.padre; p; p = p.padre) if (coincide(s, p, e, i - 1)) return true; return false }
  const antes = (n.padre?.hijos ?? []).slice(0, n.padre?.hijos.indexOf(n) ?? 0)
  return union === '+' ? antes.length > 0 && coincide(s, antes.at(-1)!, e, i - 1) : antes.some((h) => coincide(s, h, e, i - 1))
}

export interface Ventana { ancho: number; alto: number }
const seCumple = (consulta: string, v: Ventana): boolean => {
  if (consulta.includes('prefers-reduced-motion')) return false
  return consulta.split(' and ').every((c) => {
    const m = /\((min|max)-(width|height): (\d+)px\)/.exec(c)
    if (!m) throw new Error(`Condición sin entender: ${consulta}`)
    const mide = m[2] === 'width' ? v.ancho : v.alto
    return m[1] === 'min' ? mide >= Number(m[3]) : mide <= Number(m[3])
  })
}

/** Lo que es de la regla y las reglas que lleva dentro. */
function separar(cuerpo: string): [string, string] {
  let [propio, dentro, i] = ['', '', 0]
  for (let abre = cuerpo.indexOf('{'); abre >= 0; abre = cuerpo.indexOf('{', i)) {
    const empieza = cuerpo.lastIndexOf(';', abre) + 1 || 0
    const desde = Math.max(i, empieza)
    propio += cuerpo.slice(i, desde)
    let [fin, hondo] = [abre + 1, 1]
    for (; hondo; fin++) { if (cuerpo[fin] === '{') hondo++; if (cuerpo[fin] === '}') hondo-- }
    dentro += cuerpo.slice(desde, fin)
    i = fin
  }
  return [propio + cuerpo.slice(i), dentro]
}

export class Hoja {
  private porClase = new Map<string, Regla[]>()
  private resto: Regla[] = []
  private orden = 0
  constructor(css: string, private ventana: Ventana = { ancho: 1280, alto: 800 }) { this.leer(css.replace(/\/\*[\s\S]*?\*\//g, '')) }

  /** `padre`: el selector de la regla que las envuelve, si van anidadas. */
  private leer(css: string, padre = ''): void {
    let i = 0
    while (i < css.length) {
      const abre = css.indexOf('{', i)
      if (abre < 0) return
      let [fin, hondo] = [abre + 1, 1]
      for (; hondo; fin++) { if (css[fin] === '{') hondo++; if (css[fin] === '}') hondo-- }
      const [cabeza, cuerpo] = [css.slice(i, abre).trim(), css.slice(abre + 1, fin - 1)]
      i = fin
      if (cabeza.startsWith('@media')) { if (seCumple(cabeza.slice(6).trim(), this.ventana)) this.leer(cuerpo, padre) }
      else if (/^@(keyframes|font-face)/.test(cabeza)) continue
      else if (cabeza.startsWith('@')) throw new Error(`Regla sin entender: ${cabeza}`)
      else {
        const suyos = sinFuera(cabeza, ',').flatMap((s) => (padre ? sinFuera(padre, ',') : ['']).map((p) => (s.includes('&') ? s.replaceAll('&', p) : `${p} ${s}`).trim()))
        const [propio, dentro] = separar(cuerpo)
        if (dentro) this.leer(dentro, suyos.join(', '))
        const declaraciones = sinFuera(propio, ';').map((d): [string, string, boolean] => {
          const dos = d.indexOf(':')
          const valor = d.slice(dos + 1).trim()
          return [d.slice(0, dos).trim(), valor.replace(/\s*!important$/, ''), valor.endsWith('!important')]
        })
        for (const s of suyos) {
          // Lo que es del navegador y no de un elemento.
          if (/::(-webkit|selection|backdrop)/.test(s)) continue
          const leido = selector(s)
          const regla = { selector: leido, declaraciones, orden: this.orden++ }
          const clave = leido.partes.at(-1)!.clase
          if (clave) this.porClase.set(clave, [...(this.porClase.get(clave) ?? []), regla])
          else this.resto.push(regla)
        }
      }
    }
  }

  /** Lo que las hojas dicen de ese elemento, sin herencia. Se recuerda: cambiar de colores no cambia qué reglas valen. */
  propias(n: Nodo, e: Estado, pseudo = ''): Map<string, string> {
    let suyos = this.memoria.get(e)
    if (!suyos) this.memoria.set(e, (suyos = new Map<Nodo, Map<string, Map<string, string>>>()))
    let deNodo = suyos.get(n)
    if (!deNodo) suyos.set(n, (deNodo = new Map<string, Map<string, string>>()))
    let m = deNodo.get(pseudo)
    if (!m) deNodo.set(pseudo, (m = this.calcular(n, e, pseudo)))
    return m
  }
  private memoria = new WeakMap<Estado, Map<Nodo, Map<string, Map<string, string>>>>()
  private calcular(n: Nodo, e: Estado, pseudo: string): Map<string, string> {
    const suyas = [...this.resto, ...[...n.clases].flatMap((c) => this.porClase.get(c) ?? [])].filter((r) => r.selector.pseudo === pseudo && coincide(r.selector, n, e))
    suyas.sort((a, b) => a.selector.peso - b.selector.peso || a.orden - b.orden)
    const salida = new Map<string, string>()
    if (!pseudo) for (const p of ['fill', 'stroke', 'fill-opacity', 'opacity']) if (n.atributos[p]) salida.set(p, n.atributos[p])
    const fuertes: [string, string][] = []
    // Volver a poner una propiedad la lleva al final: `background` y `background-color` se pisan por orden.
    const poner = (p: string, v: string) => { salida.delete(p); salida.set(p, v) }
    for (const r of suyas) for (const [p, v, fuerte] of r.declaraciones) { if (fuerte) fuertes.push([p, v]); else poner(p, v) }
    if (!pseudo) for (const d of sinFuera(n.atributos.style ?? '', ';')) poner(d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim())
    for (const [p, v] of fuertes) poner(p, v)
    return salida
  }
}

/** Rojo, verde, azul de 0 a 255 y opacidad de 0 a 1. */
export type Color = readonly [number, number, number, number]
const NADA: Color = [0, 0, 0, 0]
export const encima = (c: Color, fondo: Color, opacidad = 1): Color => {
  const a = c[3] * opacidad
  return [0, 1, 2].map((i) => c[i]! * a + fondo[i]! * (1 - a)).concat(1) as unknown as Color
}
const luz = (c: Color) => [0.2126, 0.7152, 0.0722].reduce((n, k, i) => { const v = c[i]! / 255; return n + k * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) }, 0)
export const contraste = (a: Color, b: Color): number => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p) as [number, number]; return (x + 0.05) / (y + 0.05) }

/** Un elemento con sus antepasados ya resueltos. */
export class Vista {
  readonly variables: ReadonlyMap<string, string>
  readonly propias: Map<string, string>
  readonly color: Color
  /** Lo que se ve justo debajo de su contenido. */
  readonly fondo: Color
  readonly oculto: boolean
  readonly opacidad: number
  constructor(readonly nodo: Nodo, readonly padre: Vista | null, hoja: Hoja, estado: Estado, readonly pseudo = '', paleta?: ReadonlyMap<string, string>) {
    this.propias = hoja.propias(nodo, estado, pseudo)
    const nuevas = [...this.propias].filter(([p]) => p.startsWith('--'))
    // Las variables se resuelven donde se declaran, como en un navegador.
    if (nuevas.length || !padre) {
      const m = new Map(padre?.variables ?? paleta)
      for (const [p, v] of nuevas) m.set(p, v)
      for (const [p, v] of nuevas) m.set(p, resolver(v, m, padre?.variables, p))
      this.variables = m
    } else this.variables = padre.variables
    this.color = this.leer('color', padre?.color ?? [0, 0, 0, 1])
    this.oculto = (padre?.oculto ?? false) || this.valor('display') === 'none' || this.valor('visibility') === 'hidden' || this.valor('opacity') === '0'
    this.opacidad = Number(this.valor('opacity') ?? 1)
    this.fondo = encima(this.colorDeFondo(), padre?.fondo ?? [0, 0, 0, 1], this.opacidad)
  }
  valor(p: string): string | undefined { const v = this.propias.get(p); return v === undefined ? undefined : resolver(v, this.variables) }
  private colorDeFondo(): Color {
    let c = NADA
    for (const [p] of this.propias) if (p === 'background' || p === 'background-color') c = colores(this.valor(p)!, this.color)[0] ?? NADA
    return c
  }
  leer(p: string, defecto: Color): Color {
    const v = this.valor(p)
    if (v === undefined || v === 'inherit') return defecto
    const [c] = colores(v, this.padre?.color ?? defecto)
    if (!c) throw new Error(`Color sin entender en ${p}: ${v}`)
    return c
  }
  /** Un color del elemento como acaba viéndose, con las opacidades de los de fuera. */
  visto(c: Color, sobre: Color = this.fondo): Color {
    let r = encima(c, sobre)
    for (const v of this.arriba()) if (v.opacidad < 1) r = encima(r, v.padre?.fondo ?? sobre, v.opacidad)
    return r
  }
  /** Los colores con que se dibuja su contorno: borde, sombra recta o raya de foco. */
  contornos(...cuales: string[]): Color[] {
    return [...this.propias.keys()].filter((p) => cuales.some((c) => p === c || (c === 'border' && /^border(-(top|right|bottom|left))?(-color)?$/.test(p)))).flatMap((p) => {
      const v = this.valor(p)!
      return /^(0|none)$/.test(v.trim()) ? [] : colores(v, this.color).filter((c) => c[3] > 0)
    })
  }
  /** Él y sus antepasados, de dentro afuera. */
  private arriba(): Vista[] { return [this, ...(this.padre?.arriba() ?? [])] }
  /** Se hereda; `none` es que no se pinta. */
  private pintura(p: 'fill' | 'stroke', defecto: Color): Color {
    for (const v of this.arriba()) {
      const f = v.valor(p)
      if (f !== undefined) return f === 'none' ? NADA : f === 'currentColor' ? this.color : (colores(f, this.color)[0] ?? NADA)
    }
    return defecto
  }
  get relleno(): Color { return this.pintura('fill', [0, 0, 0, 1]) }
  get trazo(): Color { return this.pintura('stroke', NADA) }
}

function resolver(valor: string, vars: ReadonlyMap<string, string>, fuera?: ReadonlyMap<string, string>, propia?: string): string {
  let v = valor
  for (let vueltas = 0; v.includes('var('); vueltas++) {
    if (vueltas > 40) throw new Error(`Variable circular: ${valor}`)
    const i = v.lastIndexOf('var(')
    let [fin, hondo] = [i + 4, 1]
    for (; hondo; fin++) { if (v[fin] === '(') hondo++; if (v[fin] === ')') hondo-- }
    const [nombre, ...otro] = sinFuera(v.slice(i + 4, fin - 1), ',')
    const puesto = nombre === propia ? fuera?.get(nombre!) : vars.get(nombre!)
    const texto = puesto ?? (otro.length ? otro.join(',') : undefined)
    if (texto === undefined) throw new Error(`Falta la variable ${nombre}`)
    v = v.slice(0, i) + texto + v.slice(fin)
  }
  return v
}

/** Todos los colores que aparecen en un valor, en orden. */
export function colores(valor: string, actual: Color): Color[] {
  const salida: Color[] = []
  let v = valor.trim()
  while (v) {
    let m: RegExpExecArray | null
    if ((m = /^#([0-9a-f]{3,8})\b/i.exec(v))) {
      const h = m[1]!.length < 6 ? [...m[1]!].map((x) => x + x).join('') : m[1]!
      salida.push([0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1) as unknown as Color)
    } else if ((m = /^rgba?\(([^)]*)\)/.exec(v))) {
      const [r, g, b, a = 1] = m[1]!.split(/[\s,/]+/).filter(Boolean).map((x) => (x.endsWith('%') ? parseFloat(x) / 100 : Number(x)))
      salida.push([r!, g!, b!, a])
    } else if (v.startsWith('color-mix(')) {
      let [fin, hondo] = [10, 1]
      for (; hondo; fin++) { if (v[fin] === '(') hondo++; if (v[fin] === ')') hondo-- }
      const [, uno, dos] = sinFuera(v.slice(10, fin - 1), ',')
      const parte = (t: string) => { const p = /(?:^|\s)([\d.]+)%\s*$/.exec(t); return p ? Number(p[1]) / 100 : null }
      const [a, b] = [colores(uno!, actual)[0]!, colores(dos!, actual)[0]!]
      const p = parte(uno!) ?? 1 - (parte(dos!) ?? 0.5)
      const alfa = a[3] * p + b[3] * (1 - p)
      salida.push(alfa === 0 ? NADA : ([0, 1, 2].map((i) => (a[i]! * a[3] * p + b[i]! * b[3] * (1 - p)) / alfa).concat(alfa) as unknown as Color))
      m = Object.assign([v.slice(0, fin)], { index: 0, input: v }) as unknown as RegExpExecArray
    } else if ((m = /^transparent\b/.exec(v))) salida.push(NADA)
    else if ((m = /^currentcolor\b/i.exec(v))) salida.push(actual)
    else if ((m = /^(white|black)\b/.exec(v))) salida.push(m[1] === 'white' ? [255, 255, 255, 1] : [0, 0, 0, 1])
    else m = /^(url\([^)]*\)|[\w.%-]+\(|[^\s,()#]+|.)/.exec(v)!
    v = v.slice(m[0].length).trimStart()
  }
  return salida
}
