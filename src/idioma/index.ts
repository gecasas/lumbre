import { en } from './en'
import { es, type Textos } from './es'
import type { Idioma } from './formatos'

export { IDIOMAS, LOCALE, porIdioma, type Idioma } from './formatos'
export type { Textos } from './es'

export const TEXTOS: Readonly<Record<Idioma, Textos>> = { es, en }

/**
 * El idioma puesto y sus textos. Son enlaces vivos: quien los lee al pintar ve siempre los de ahora. No se guardan en
 * constantes de módulo, que se quedarían en el idioma del arranque.
 */
export let idioma: Idioma = 'es'
export let tx: Textos = es

/** Solo lo llama la tienda, antes de avisar de que algo ha cambiado. */
export function ponerIdioma(nuevo: Idioma): void {
  idioma = nuevo
  tx = TEXTOS[nuevo]
}

/** Lo mismo dicho en cada idioma: para reconocer algo que se creó en el otro. */
export const enTodos = (cual: (t: Textos) => string): string[] => Object.values(TEXTOS).map(cual)
