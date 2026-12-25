import { NIVELES, type Sorpresa } from './sorpresa'

/** Todo lo que haya en `sorpresas/`, sin tener que apuntarlo en ningún sitio. */
export const CATALOGO: readonly Sorpresa[] = Object.values(import.meta.glob<Sorpresa>('./sorpresas/*.ts', { eager: true, import: 'default' })).sort(
  (a, b) => NIVELES.indexOf(a.nivel) - NIVELES.indexOf(b.nivel) || a.nombre.localeCompare(b.nombre, 'es'),
)
