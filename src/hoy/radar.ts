/** Geometría de la rueda, sin nada de dibujo: puntos, trazos de SVG y dónde cabe cada nombre. */
export type Punto = readonly [number, number]

const dos = (n: number) => Math.round(n * 100) / 100
/** El primer eje, arriba, y los demás como las agujas del reloj. */
export const enEje = (i: number, n: number, radio: number, vuelta = 0): Punto => {
  const angulo = ((i + vuelta) / n) * 2 * Math.PI - Math.PI / 2
  return [dos(Math.cos(angulo) * radio), dos(Math.sin(angulo) * radio)]
}
/** Un cero se separa apenas del centro, para que se vea en qué eje está. */
const MINIMO = 0.04
export const vertices = (valores: readonly number[], radio: number): Punto[] => valores.map((v, i) => enEje(i, valores.length, radio * Math.max(v, MINIMO)))

export const recto = (p: readonly Punto[]): string => `M${p.map(([x, y]) => `${x} ${y}`).join('L')}Z`

/** Una curva cerrada que pasa por todos los puntos, sin picos. */
export function curvo(p: readonly Punto[]): string {
  const n = p.length
  const en = (i: number) => p[(i + n) % n]!
  const tramos = p.map((_, i) => {
    const [a, b, c, d] = [en(i - 1), en(i), en(i + 1), en(i + 2)]
    const k = 0.16
    return `C${dos(b[0] + (c[0] - a[0]) * k)} ${dos(b[1] + (c[1] - a[1]) * k)} ${dos(c[0] - (d[0] - b[0]) * k)} ${dos(c[1] - (d[1] - b[1]) * k)} ${c[0]} ${c[1]}`
  })
  return `M${en(0)[0]} ${en(0)[1]}${tramos.join('')}Z`
}

/** Un pétalo: la porción de su eje, hasta donde llega su valor. */
export function petalo(i: number, n: number, radio: number): string {
  const [a, b] = [enEje(i, n, radio, -0.44), enEje(i, n, radio, 0.44)]
  return `M0 0L${a[0]} ${a[1]}A${dos(radio)} ${dos(radio)} 0 0 1 ${b[0]} ${b[1]}Z`
}

/** Parte un texto en renglones que quepan. Una palabra más larga que el renglón también se parte: nada se corta. */
export function partir(texto: string, ancho: number, medir: (t: string) => number): string[] {
  const renglones: string[] = []
  let actual = ''
  for (let palabra of texto.split(/\s+/).filter(Boolean)) {
    if (actual && medir(`${actual} ${palabra}`) <= ancho) {
      actual += ` ${palabra}`
      continue
    }
    if (actual) renglones.push(actual)
    while (medir(palabra) > ancho && palabra.length > 1) {
      let k = palabra.length - 1
      while (k > 1 && medir(palabra.slice(0, k)) > ancho) k--
      renglones.push(palabra.slice(0, k))
      palabra = palabra.slice(k)
    }
    actual = palabra
  }
  return actual ? [...renglones, actual] : renglones
}

export interface Nombre {
  renglones: string[]
  ancla: 'start' | 'middle' | 'end'
  x: number
  /** Borde de arriba. */
  y: number
}

/**
 * Coloca los nombres alrededor sin que se pisen. Los de los lados parten del ecuador y, si no caben,
 * se apartan hacia arriba o hacia abajo, nunca hacia la rueda.
 */
export function colocarNombres(nombres: readonly string[], radio: number, anchoLado: number, alto: number, medir: (t: string) => number): Nombre[] {
  const n = nombres.length
  const HUECO = 8
  const salida = nombres.map((texto, i): Nombre => {
    const [x, y] = enEje(i, n, radio + 14)
    const centro = Math.abs(x) < 1
    const renglones = partir(texto, centro ? anchoLado * 1.4 : Math.min(anchoLado, anchoLado + radio + 14 - Math.abs(x)), medir)
    const h = renglones.length * alto
    // Cuanto más alto o más bajo queda, más cerca pasa la rueda por debajo de su esquina.
    const libre = Math.sqrt(Math.max(0, (radio + 10) ** 2 - x * x))
    const arriba = centro ? (y < 0 ? y - h : y) : y < 0 ? Math.min(y - h / 2, -libre - h) : Math.max(y - h / 2, libre)
    return { renglones, ancla: centro ? 'middle' : x < 0 ? 'end' : 'start', x, y: Math.abs(x) > radio + 10 ? y - h / 2 : arriba }
  })
  const h = (e: Nombre) => e.renglones.length * alto
  for (const lado of ['start', 'end']) {
    const suyos = salida.filter((e) => e.ancla === lado).sort((a, b) => a.y + h(a) / 2 - b.y - h(b) / 2)
    // Se reparte desde el que está más cerca del ecuador.
    const medio = suyos.reduce((k, e, i) => (Math.abs(e.y + h(e) / 2) < Math.abs(suyos[k]!.y + h(suyos[k]!) / 2) ? i : k), 0)
    for (let i = medio + 1; i < suyos.length; i++) suyos[i]!.y = Math.max(suyos[i]!.y, suyos[i - 1]!.y + h(suyos[i - 1]!) + HUECO)
    for (let i = medio - 1; i >= 0; i--) suyos[i]!.y = Math.min(suyos[i]!.y, suyos[i + 1]!.y - h(suyos[i]!) - HUECO)
  }
  for (const e of salida) {
    if (e.ancla !== 'middle') continue
    const mitad = Math.max(...e.renglones.map(medir)) / 2 + HUECO
    const cerca = salida.filter((o) => o.ancla !== 'middle' && Math.abs(o.x) < mitad && Math.sign(o.y + h(o) / 2) === Math.sign(e.y + h(e) / 2))
    for (const o of cerca) e.y = e.y < 0 ? Math.min(e.y, o.y - h(e) - HUECO / 2) : Math.max(e.y, o.y + h(o) + HUECO / 2)
  }
  return salida
}
