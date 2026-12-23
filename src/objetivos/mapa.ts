import type { Objetivo, Paso } from './tipos'

/** Todo en píxeles de pantalla y múltiplos de 3, que es el píxel de la app. */
export const CENTRO = 72
export const OBJETIVO = { ancho: 198, alto: 72 }
export const PASO = { ancho: 246, alto: 45 }
const HUECO = 42
/** Entre un paso y el siguiente, y entre un objetivo y el siguiente. */
const [JUNTOS, APARTE] = [6, 30]
const GROSOR = 3
const LADO = HUECO + OBJETIVO.ancho + HUECO + PASO.ancho

/** Desde este ancho caben las dos mitades; con menos, todo cuelga hacia la derecha. */
export const ANCHO_DOBLE = CENTRO + 2 * LADO

interface Caja { x: number; y: number }
export interface Rama extends Caja {
  objetivo: Objetivo
  pasos: (Caja & { paso: Paso })[]
}
export interface Mapa {
  ancho: number
  alto: number
  centro: Caja
  ramas: Rama[]
  enlaces: { trazo: string; color: string | null }[]
}

const aPixel = (n: number) => Math.round(n / GROSOR) * GROSOR
const altoDe = (o: Objetivo) => Math.max(OBJETIVO.alto, o.pasos.length * (PASO.alto + JUNTOS) - JUNTOS)
const altoLado = (l: readonly Objetivo[]) => l.reduce((a, o) => a + altoDe(o) + APARTE, -APARTE)

/** Un codo: sale recto, sube o baja por el medio del hueco y llega recto. */
function codo(x0: number, y0: number, x1: number, y1: number): string {
  const medio = aPixel((x0 + x1) / 2)
  const h = (a: number, b: number, y: number) => `M${Math.min(a, b)} ${y}h${Math.abs(b - a)}v${GROSOR}H${Math.min(a, b)}z`
  const [arriba, abajo] = [Math.min(y0, y1), Math.max(y0, y1)]
  const izquierda = Math.min(x0, x1)
  const derecha = Math.max(x0, x1)
  const [yi, yd] = x0 < x1 ? [y0, y1] : [y1, y0]
  return `${h(izquierda, medio + GROSOR, yi)}${h(medio, derecha, yd)}M${medio} ${arriba}h${GROSOR}V${abajo + GROSOR}h-${GROSOR}z`
}

/** Los objetivos salen del centro y los pasos, de cada objetivo. Se reparten para que los dos lados pesen parecido. */
export function dibujarMapa(objetivos: readonly Objetivo[], disponible: number): Mapa {
  const doble = disponible >= ANCHO_DOBLE && objetivos.length > 1
  const lados: [Objetivo[], Objetivo[]] = [[], []]
  for (const o of objetivos) (doble && altoLado(lados[1]) > altoLado(lados[0]) ? lados[0] : lados[1]).push(o)
  const alto = Math.max(CENTRO, ...lados.map(altoLado))
  const xCentro = doble ? LADO : 0
  const centro = { x: xCentro, y: aPixel((alto - CENTRO) / 2) }
  const medioCentro = aPixel(centro.y + CENTRO / 2 - 1)
  const ramas: Rama[] = []
  const enlaces: Mapa['enlaces'] = []
  lados.forEach((lado, i) => {
    const derecha = i === 1
    let y = aPixel((alto - altoLado(lado)) / 2)
    const xObjetivo = derecha ? xCentro + CENTRO + HUECO : xCentro - HUECO - OBJETIVO.ancho
    const xPaso = derecha ? xObjetivo + OBJETIVO.ancho + HUECO : xObjetivo - HUECO - PASO.ancho
    for (const objetivo of lado) {
      const suyo = altoDe(objetivo)
      const caja = { x: xObjetivo, y: aPixel(y + (suyo - OBJETIVO.alto) / 2) }
      const medio = aPixel(caja.y + OBJETIVO.alto / 2 - 1)
      const altoPasos = objetivo.pasos.length * (PASO.alto + JUNTOS) - JUNTOS
      const y0 = aPixel(y + (suyo - altoPasos) / 2)
      const pasos = objetivo.pasos.map((paso, n) => ({ paso, x: xPaso, y: y0 + n * (PASO.alto + JUNTOS) }))
      const completo = pasos.length > 0 && objetivo.pasos.every((p) => p.hecho !== null)
      enlaces.push({ trazo: derecha ? codo(xCentro + CENTRO, medioCentro, caja.x, medio) : codo(xCentro, medioCentro, caja.x + OBJETIVO.ancho, medio), color: completo ? objetivo.color : null })
      for (const p of pasos) {
        const medioPaso = aPixel(p.y + PASO.alto / 2 - 1)
        enlaces.push({ trazo: derecha ? codo(caja.x + OBJETIVO.ancho, medio, p.x, medioPaso) : codo(caja.x, medio, p.x + PASO.ancho, medioPaso), color: p.paso.hecho ? objetivo.color : null })
      }
      ramas.push({ ...caja, objetivo, pasos })
      y += suyo + APARTE
    }
  })
  // Los encendidos se pintan al final: donde comparten tramo, se ve el color.
  enlaces.sort((a, b) => Number(a.color !== null) - Number(b.color !== null))
  return { ancho: doble ? ANCHO_DOBLE : CENTRO + LADO, alto, centro, ramas, enlaces }
}
