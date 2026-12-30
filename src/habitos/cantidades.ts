import { idioma, porIdioma } from '../idioma'
import { aPunto, marcas } from '../idioma/numeros'
import { UNO } from './tipos'

const FORMATO = porIdioma((locale) => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }))

/** De centésimas a texto: 750 es «7,5». */
export const mostrar = (centesimas: number): string => FORMATO[idioma].format(centesimas / UNO)

/** Para un campo editable: sin separar los miles, que al volver a leerlo parecerían decimales. */
export const paraEditar = (centesimas: number): string => String(centesimas / UNO).replace('.', marcas().decimal)

/** De texto a centésimas, con coma o punto decimal. `null` si no es un número de cero en adelante. */
export function leerCantidad(texto: string): number | null {
  // En inglés, «10,000» son diez mil. En español «10.000» no se admite: siempre se ha avisado, por si eran diez.
  const limpio = idioma === 'en' ? aPunto(texto.trim()) : texto.trim().replace(',', '.')
  if (!/^\d{1,7}(\.\d{0,2})?$/.test(limpio)) return null
  return Math.round(Number(limpio) * UNO)
}
