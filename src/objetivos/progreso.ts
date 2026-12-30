import type { Objetivo, Paso } from './tipos'
import { tx } from '../idioma'

export interface Progreso {
  hechos: number
  total: number
  /** De 0 a 1. Sin pasos no hay nada que medir: 0. */
  parte: number
  /** El primero sin hacer, en su orden. */
  siguiente: Paso | null
  completado: boolean
}

export function progresoDe({ pasos }: Pick<Objetivo, 'pasos'>): Progreso {
  const hechos = pasos.filter((p) => p.hecho !== null).length
  const total = pasos.length
  return { hechos, total, parte: total ? hechos / total : 0, siguiente: pasos.find((p) => p.hecho === null) ?? null, completado: total > 0 && hechos === total }
}

/** Si con ese paso se consigue el objetivo entero. Vale igual antes y después de marcarlo. */
export const esElUltimo = (pasos: readonly Paso[], id: number): boolean => pasos.every((p) => p.id === id || p.hecho !== null)

/** Los que se ven: primero lo que está a medias; lo completado, al final. Dentro de cada grupo, en su orden. */
export function enOrden(objetivos: readonly Objetivo[]): Objetivo[] {
  const vivos = objetivos.filter((o) => !o.archivado)
  return [...vivos.filter((o) => !progresoDe(o).completado), ...vivos.filter((o) => progresoDe(o).completado)]
}

/** El motivo por el que no se puede guardar, o `null`. */
export function problemaObjetivo(o: { nombre: string; pasos: readonly { texto: string }[] }): string | null {
  if (!o.nombre.trim()) return tx.comun.ponleNombre
  if (o.nombre.length > 120) return tx.comun.nombreLargo
  if (o.pasos.some((p) => !p.texto.trim())) return tx.objetivos.pasoVacio
  if (o.pasos.some((p) => p.texto.length > 200)) return tx.objetivos.pasoLargo
  return null
}
