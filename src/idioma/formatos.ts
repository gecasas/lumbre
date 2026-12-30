export type Idioma = 'es' | 'en'
export const IDIOMAS: readonly Idioma[] = ['es', 'en']

/** El inglés es el británico: 24 horas, lunes primero y «23 December». El dinero va en euros en los dos. */
export const LOCALE: Readonly<Record<Idioma, string>> = { es: 'es-ES', en: 'en-GB' }

/** «1 día», «2 días», con los miles como se escriben en ese idioma. */
export const pluralEn = (idioma: Idioma) => {
  const numero = new Intl.NumberFormat(LOCALE[idioma])
  return (n: number, uno: string, varios: string): string => `${numero.format(n)} ${n === 1 ? uno : varios}`
}

/** Uno por idioma, hecho una sola vez: crear un formato de `Intl` cuesta mucho más que usarlo. */
export const porIdioma = <T>(hacer: (locale: string) => T): Readonly<Record<Idioma, T>> => ({ es: hacer(LOCALE.es), en: hacer(LOCALE.en) })

/** Algo por cada día de la semana, desde el lunes. */
export type Siete = readonly [string, string, string, string, string, string, string]
/** Algo por cada nivel de ánimo o de energía, del 1 al 5. */
export type Cinco = readonly [string, string, string, string, string]
/** Lo que va antes y después de un nombre en negrita. */
export type Dos = readonly [antes: string, despues: string]
/** Una plantilla de lista. Los campos propios van en el orden de `src/listas/plantillas.ts`; las opciones son del que las tiene. */
export interface TextosPlantilla {
  nombre: string
  nota: string
  estados: readonly [pendiente: string, curso: string, hecho: string]
  propios: readonly string[]
  opciones: readonly string[]
}
/** Qué se escribe en cada clase de lista: lo que se pide, lo que se lee cuando está vacía y tres ejemplos. */
export interface Pistas { pedir: string; vacia: string; ejemplos: readonly [string, string, string] }
/** Un evento del paisaje. `cuento`, cuando ya se ha visto; `pista`, mientras falta: intriga y no lo dice. Las formas, en el orden de su archivo. */
export interface TextosEvento { titulo: string; cuento: string; pista: string; formas?: readonly string[] }
