/**
 * Por dónde sube la escalera de un objetivo. Cuanto más largo, más recorrido: corto (1 a 3 pasos), una escalera sin
 * más; medio (4 a 7), un descansillo con su farol; largo (8 o más), tramos de cuatro con un hito en cada descansillo
 * y un faro en lo alto. Aquí solo hay medidas: cada estilo la dibuja a su manera.
 */
export type Largo = 'corto' | 'medio' | 'largo'
export interface Peldano {
  x: number
  ancho: number
  /** Del suelo al peldaño. */
  alto: number
}
export interface Adorno {
  /** Centro, y el suelo sobre el que está. */
  x: number
  alto: number
  /** Se enciende al llegar a este peldaño. */
  en: number
  /** Los hitos van numerados. */
  numero: number
}
export interface Traza {
  largo: Largo
  ancho: number
  alto: number
  peldanos: Peldano[]
  adornos: Adorno[]
  meta: { x: number; alto: number }
}

/** Más peldaños que estos no se distinguen: se agrupan. */
export const MAXIMO = 24
const TRAMO = 4
/** En «píxeles» de tres por tres. `cima`, lo que mide lo que hay arriba del todo. */
const MEDIDAS = { corto: { ancho: 39, sube: 13, cima: 9 }, medio: { ancho: 48, sube: 14, cima: 10 }, largo: { ancho: 72, sube: 16, cima: 15 } } as const

export const largoDe = (pasos: number): Largo => (pasos <= 3 ? 'corto' : pasos <= 7 ? 'medio' : 'largo')

export function trazarEscalera(pasos: number): Traza {
  const n = Math.min(MAXIMO, Math.max(1, pasos))
  const largo = largoDe(pasos)
  const { ancho, sube, cima } = MEDIDAS[largo]
  const descansa = (i: number) => i < n - 1 && (largo === 'medio' ? i === Math.floor(n / 2) - 1 : largo === 'largo' && i % TRAMO === TRAMO - 1 && i < n - 2)
  // En lo alto hace falta sitio para la meta.
  const pesos = Array.from({ length: n }, (_, i) => (i === n - 1 ? (largo === 'corto' ? 1.2 : largo === 'medio' ? 1.5 : 3) : descansa(i) ? 2 : 1))
  const total = pesos.reduce((a, b) => a + b, 0)
  const peldanos: Peldano[] = []
  const adornos: Adorno[] = []
  let [llevado, x] = [0, 0]
  pesos.forEach((p, i) => {
    llevado += p
    const fin = Math.round((llevado / total) * ancho)
    const alto = Math.max(1, Math.round((sube * (largo === 'corto' ? (n + 1) / 4 : 1) * (i + 1)) / n))
    peldanos.push({ x, ancho: fin - x, alto })
    if (descansa(i)) adornos.push({ x: Math.round((x + fin - 1) / 2), alto, en: i + 1, numero: adornos.length + 1 })
    x = fin
  })
  const arriba = peldanos.at(-1)!
  return { largo, ancho, alto: arriba.alto + cima, peldanos, adornos, meta: { x: Math.round(arriba.x + (arriba.ancho - 1) / 2), alto: arriba.alto } }
}

/** Cuántos peldaños están hechos. Agrupados, el último solo se enciende con todo hecho. */
export const encendidos = (pasos: number, hechos: number): number => (pasos > MAXIMO ? Math.floor((hechos / pasos) * MAXIMO) : hechos)
