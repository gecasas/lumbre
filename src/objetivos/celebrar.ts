import type { Tienda } from '../estado/tienda'
import { celebrar, type Celebracion } from '../paisaje/celebraciones'
import type { Fecha } from '../reloj/fechas'
import { progresoDe } from './progreso'
import type { Objetivo } from './tipos'

const clavePaso = (id: number) => `celebrado.paso.${id}`
const claveObjetivo = (id: number) => `celebrado.objetivo.${id}`
/** Lo que se recuerda: si un número se reutiliza, el texto ya es otro. */
const recuerdo = (texto: string) => texto.slice(0, 60)

/**
 * Qué hay que celebrar al marcar ese paso, y qué se apunta para no repetirlo. Desmarcar y volver a
 * marcar no lo celebra otra vez. `objetivos` es lo que había antes de marcarlo.
 */
export function celebracionDe(objetivos: readonly Objetivo[], ajustes: ReadonlyMap<string, string>, idPaso: number): { cual: Celebracion | null; apuntar: [clave: string, valor: string][] } {
  const objetivo = objetivos.find((o) => o.pasos.some((p) => p.id === idPaso))
  const paso = objetivo?.pasos.find((p) => p.id === idPaso)
  if (!objetivo || !paso || paso.hecho !== null) return { cual: null, apuntar: [] }
  const apuntar: [string, string][] = []
  const nuevo = (clave: string, texto: string) => {
    if (ajustes.get(clave) === recuerdo(texto)) return false
    apuntar.push([clave, recuerdo(texto)])
    return true
  }
  const esPaso = nuevo(clavePaso(paso.id), paso.texto)
  const { completado } = progresoDe({ pasos: objetivo.pasos.map((p) => (p === paso ? { ...p, hecho: 'ya' } : p)) })
  const esObjetivo = completado && nuevo(claveObjetivo(objetivo.id), objetivo.nombre)
  return { cual: esObjetivo ? 'objetivo' : esPaso ? 'paso' : null, apuntar }
}

/** Lo que hay que dar por celebrado al desmarcar un paso. */
export function yaCelebrado(objetivos: readonly Objetivo[], idPaso: number): [clave: string, valor: string][] {
  const objetivo = objetivos.find((o) => o.pasos.some((p) => p.id === idPaso))
  const paso = objetivo?.pasos.find((p) => p.id === idPaso)
  if (!objetivo || !paso || paso.hecho === null) return []
  const lista: [string, string][] = [[clavePaso(paso.id), recuerdo(paso.texto)]]
  if (progresoDe(objetivo).completado) lista.push([claveObjetivo(objetivo.id), recuerdo(objetivo.nombre)])
  return lista
}

/** Marca o desmarca un paso y, si toca, lo celebra en el paisaje. */
export function marcarPaso(tienda: Tienda, id: number, dia: Fecha | null): void {
  const antes = tienda.leer()
  tienda.marcarPaso(id, dia)
  if (antes.clase !== 'lista') return
  if (dia === null) {
    // Lo conseguido antes de que hubiera celebraciones cuenta como celebrado.
    for (const [clave, valor] of yaCelebrado(antes.objetivos, id)) if (antes.ajustes.get(clave) !== valor) tienda.ajustar(clave, valor)
    return
  }
  const { cual, apuntar } = celebracionDe(antes.objetivos, antes.ajustes, id)
  for (const [clave, valor] of apuntar) tienda.ajustar(clave, valor)
  if (cual) celebrar(cual)
}
