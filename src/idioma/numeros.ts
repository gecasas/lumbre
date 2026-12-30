import { idioma } from './index'

/** En inglés, «1,234.50». En español, «1.234,50». Al leer, el otro signo también vale de decimal si no puede ser de miles. */
export const marcas = (): { miles: string; decimal: string } => (idioma === 'en' ? { miles: ',', decimal: '.' } : { miles: '.', decimal: ',' })

/** Con los miles bien puestos, de tres en tres. */
const conMiles = { ',': /^-?\d{1,3}(?:,\d{3})+(?:\.\d*)?$/, '.': /^-?\d{1,3}(?:\.\d{3})+(?:,\d*)?$/ }

/** Lo escrito, con punto decimal y sin miles: «1.234,5» en español y «1,234.5» en inglés son «1234.5». */
export function aPunto(texto: string): string {
  const { miles, decimal } = marcas()
  return conMiles[miles as ',' | '.'].test(texto) ? texto.replaceAll(miles, '').replace(decimal, '.') : texto.replace(',', '.')
}
