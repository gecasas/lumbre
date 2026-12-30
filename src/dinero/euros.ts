import { idioma, porIdioma } from '../idioma'
import { marcas } from '../idioma/numeros'

const FORMATO = porIdioma((locale) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', useGrouping: true }))

/** De céntimos a «1.234,50 €», o «€1,234.50» en inglés. */
export const mostrarEuros = (centimos: number): string => FORMATO[idioma].format(centimos / 100)

/** Para un campo editable: sin símbolo, sin signo y sin separar los miles. */
export const paraEditarEuros = (centimos: number): string => {
  const [n, resto] = [Math.floor(Math.abs(centimos) / 100), Math.abs(centimos) % 100]
  return resto ? `${n}${marcas().decimal}${String(resto).padStart(2, '0')}` : String(n)
}

/** Por el signo decimal de cada idioma. */
const PATRONES = { ',': /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/, '.': /^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/ }

export const MAXIMO = 100_000_000_000

/**
 * De texto a céntimos, sin pasar por decimales. `null` si no es una cantidad mayor que cero.
 * Se admite «12,5», «12.50» y «1.234,56». «1.234» son mil doscientos treinta y cuatro, como se escribe en España.
 * En inglés es al revés: «1,234» y «1,234.56» van con miles, y «12,50» vale igual.
 */
export function leerEuros(texto: string): number | null {
  const limpio = texto.replace(/[\s€]/g, '')
  const { miles, decimal } = marcas()
  const m = PATRONES[decimal as ',' | '.'].exec(limpio) ?? /^(\d+)[.,](\d{1,2})$/.exec(limpio)
  if (!m) return null
  const centimos = Number(m[1]!.replaceAll(miles, '')) * 100 + Number((m[2] ?? '').padEnd(2, '0'))
  return centimos > 0 && centimos <= MAXIMO ? centimos : null
}
