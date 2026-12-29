/**
 * Las muestras de aviso que se piden desde el panel secreto. Viven solo en la memoria y en su propia cola: no tocan el
 * álbum, las veces vistas ni los avisos de verdad que haya pendientes.
 */
import { CLAVE_AVISAR, sinAviso } from './avisos'
import { CLASIFICACION, RAREZAS, type Rareza } from './rareza'

export interface Prueba { /** Distingue dos muestras del mismo evento. */ vez: number; id: string }
/** El aviso que toca enseñar. Con `vez` es una muestra; sin ella, uno de verdad. */
export interface Turno { id: string; vez?: number }

/** El evento que hace de ejemplo de cada categoría: el primero de su lista. */
export const muestraDe = (rareza: Rareza): string => CLASIFICACION[rareza][0]!
export const LAS_CINCO: readonly string[] = RAREZAS.map(muestraDe)

let cola: readonly Prueba[] = []
let ultima = 0
const oyentes = new Set<() => void>()
const poner = (nueva: readonly Prueba[]): void => {
  cola = nueva
  oyentes.forEach((f) => f())
}

export const leerPruebas = (): readonly Prueba[] => cola
export const probar = (...ids: readonly string[]): void => poner([...cola, ...ids.map((id) => ({ id, vez: ++ultima }))])
export const pararPruebas = (): void => poner([])
export function alProbar(f: () => void): () => void {
  oyentes.add(f)
  return () => oyentes.delete(f)
}

/** Lo que hay que hacer cuando un aviso se va. Guardar, solo si era de verdad. */
export function terminar({ id, vez }: Turno, ajustes: ReadonlyMap<string, string>, guardar: (clave: string, valor: string | null) => void): void {
  if (vez === undefined) guardar(CLAVE_AVISAR, sinAviso(ajustes, id))
  else poner(cola.filter((p) => p.vez !== vez))
}
