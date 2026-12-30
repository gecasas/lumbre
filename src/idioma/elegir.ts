/** Qué idioma toca. Funciones puras: lo que hay guardado y el idioma del sistema entran como parámetros. */
import { tocaBienvenida } from '../bienvenida/bienvenida'
import type { Contenido } from '../datos/datos'
import { IDIOMAS, type Idioma } from './formatos'

/** Un ajuste más: por eso entra en las copias y en la exportación. */
export const CLAVE_IDIOMA = 'idioma'
export const leerIdioma = (texto: string | null | undefined): Idioma | null => IDIOMAS.find((i) => i === texto) ?? null

/** Quien tiene el sistema en catalán, gallego o vasco lee español antes que inglés. */
const MEJOR_ESPANOL = new Set(['es', 'ca', 'gl', 'eu', 'ast', 'an', 'oc'])
export const delSistema = (codigo: string | undefined): Idioma => (MEJOR_ESPANOL.has((codigo ?? 'es').toLowerCase().split(/[-_]/)[0]!) ? 'es' : 'en')

/** La primera vez se pregunta antes que nada. A quien ya tenía datos, nunca. */
export const tocaElegirIdioma = (c: Contenido): boolean => !leerIdioma(c.ajustes.get(CLAVE_IDIOMA)) && tocaBienvenida(c)

/** Lo que sabe la app antes de leer los datos. */
export interface Arranque {
  /** El que se eligió aquí la última vez. */
  elegido: Idioma | null
  sistema: Idioma
  /** Ya se usaba antes de que hubiera idiomas: mientras carga, español. */
  deAntes: boolean
}
export const alArrancar = ({ elegido, sistema, deAntes }: Arranque): Idioma => elegido ?? (deAntes ? 'es' : sistema)

/** El guardado. Sin él, quien empieza ve propuesto el de su sistema y quien ya estaba sigue como estaba. */
export function idiomaDe(c: Contenido, { elegido, sistema }: Pick<Arranque, 'elegido' | 'sistema'>): Idioma {
  return leerIdioma(c.ajustes.get(CLAVE_IDIOMA)) ?? elegido ?? (tocaBienvenida(c) ? sistema : 'es')
}
