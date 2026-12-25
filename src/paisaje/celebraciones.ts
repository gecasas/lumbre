/** Lo que se ha conseguido y aún no se ha celebrado. Vive en la memoria hasta que el paisaje esté a la vista. */
export type Celebracion = 'paso' | 'objetivo'

let pendiente: Celebracion | null = null
const oyentes = new Set<() => void>()

export function celebrar(cual: Celebracion): void {
  // El último paso de un objetivo es también el objetivo: solo se celebra lo grande.
  if (pendiente !== 'objetivo') pendiente = cual
  oyentes.forEach((f) => f())
}
/** La que toca, y deja de estar pendiente. */
export function tomarCelebracion(): Celebracion | null {
  const cual = pendiente
  pendiente = null
  return cual
}
export function alCelebrar(f: () => void): () => void {
  oyentes.add(f)
  return () => oyentes.delete(f)
}
