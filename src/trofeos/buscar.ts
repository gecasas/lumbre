/** El buscador del panel secreto: por el título, la variante, el trofeo o el nombre interno, sin tildes. Función pura. */
import { llano } from '../listas/campos'
import { FICHAS, type Ficha } from './fichas'
import { NOMBRE_RAREZA, type Rareza } from './rareza'

export interface Lanzable { ficha: Ficha; /** Sin variantes, una sola sin nombre. */ variantes: { forma: number | undefined; nombre: string | null }[] }

const TODOS: readonly Lanzable[] = FICHAS.map((ficha) => ({
  ficha,
  variantes: ficha.forma !== undefined ? [{ forma: ficha.forma, nombre: null }] : (ficha.sorpresa.formas?.map((nombre, forma) => ({ forma, nombre })) ?? [{ forma: undefined, nombre: null }]),
}))

export function buscarEventos(texto: string, rareza: Rareza): Lanzable[] {
  const palabras = llano(texto).split(' ').filter(Boolean)
  return TODOS.filter((l) => l.ficha.rareza === rareza).flatMap((l) => {
    const suyo = llano(`${l.ficha.titulo} ${l.ficha.id} ${NOMBRE_RAREZA[rareza]}`)
    if (palabras.every((p) => suyo.includes(p))) return [l]
    const variantes = l.variantes.filter((v) => v.nombre && palabras.every((p) => `${suyo} ${llano(v.nombre!)}`.includes(p)))
    return variantes.length ? [{ ...l, variantes }] : []
  })
}
