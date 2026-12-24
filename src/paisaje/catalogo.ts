import type { Frecuencia, Sorpresa } from './sorpresa'

const ORDEN: Frecuencia[] = ['diaria', 'semanal', 'mensual', 'fecha', 'logro']
/** Todo lo que haya en `sorpresas/`, sin tener que apuntarlo en ningún sitio. */
export const CATALOGO: readonly Sorpresa[] = Object.values(import.meta.glob<Sorpresa>('./sorpresas/*.ts', { eager: true, import: 'default' })).sort(
  (a, b) => ORDEN.indexOf(a.frecuencia) - ORDEN.indexOf(b.frecuencia) || a.nombre.localeCompare(b.nombre, 'es'),
)
