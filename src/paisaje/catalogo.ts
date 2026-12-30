import { es } from '../idioma/es'
import type { TextosEvento } from '../idioma/formatos'
import { NIVELES, type Sorpresa } from './sorpresa'

/** Siempre por el título en español: el orden entra en el sorteo y no puede depender del idioma. */
const titulo = (s: Sorpresa): string => (es.eventos as Readonly<Record<string, TextosEvento>>)[s.id]?.titulo ?? s.id

/** Todo lo que haya en `sorpresas/`, sin tener que apuntarlo en ningún sitio. */
export const CATALOGO: readonly Sorpresa[] = Object.values(import.meta.glob<Sorpresa>('./sorpresas/*.ts', { eager: true, import: 'default' })).sort(
  (a, b) => NIVELES.indexOf(a.nivel) - NIVELES.indexOf(b.nivel) || titulo(a).localeCompare(titulo(b), 'es'),
)
