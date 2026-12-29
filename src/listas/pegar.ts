import { LARGO_NOMBRE, llano } from './campos'
import type { Elemento } from './tipos'

export interface Pegado {
  nombre: string
  /** Ya está en la lista, o más arriba en lo pegado. */
  repetido: boolean
  largo: boolean
}

const VINETA = /^\s*(?:[-*•–·]|\[[ xX]?\])\s+/
const NUMERO = /^\s*\d{1,4}[.)]\s+/

/** Una cosa por línea, sin viñetas. Los números solo se quitan si los llevan todas: «2. Fast 2 Furious» puede ser un nombre. */
export function leerPegado(texto: string, elementos: readonly Elemento[]): Pegado[] {
  const lineas = texto.split(/\r?\n/).map((l) => l.replace(VINETA, '').replace(VINETA, '')).filter((l) => l.trim())
  const numeradas = lineas.length > 1 && lineas.every((l) => NUMERO.test(l))
  const vistos = new Set(elementos.map((e) => llano(e.nombre)))
  return lineas.map((l) => (numeradas ? l.replace(NUMERO, '') : l).trim().replace(/\s+/g, ' ')).filter(Boolean).map((nombre) => {
    const clave = llano(nombre)
    const repetido = vistos.has(clave)
    vistos.add(clave)
    return { nombre, repetido, largo: nombre.length > LARGO_NOMBRE }
  })
}
/** Si lo que se pega en «añadir rápido» son varias cosas. */
export const sonVarias = (texto: string): boolean => texto.split(/\r?\n/).filter((l) => l.trim()).length > 1
