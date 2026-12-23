import { UNO } from './tipos'

const FORMATO = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 })

/** De centésimas a texto: 750 es «7,5». */
export const mostrar = (centesimas: number): string => FORMATO.format(centesimas / UNO)

/** Para un campo editable: sin puntos de millar, que al volver a leerlo parecerían decimales. */
export const paraEditar = (centesimas: number): string => String(centesimas / UNO).replace('.', ',')

/** De texto a centésimas, con coma o punto decimal. `null` si no es un número de cero en adelante. */
export function leerCantidad(texto: string): number | null {
  const limpio = texto.trim().replace(',', '.')
  if (!/^\d{1,7}(\.\d{0,2})?$/.test(limpio)) return null
  return Math.round(Number(limpio) * UNO)
}
