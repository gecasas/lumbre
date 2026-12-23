const FORMATO = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: true })

/** De céntimos a «1.234,50 €». */
export const mostrarEuros = (centimos: number): string => FORMATO.format(centimos / 100)

/** Para un campo editable: sin símbolo, sin signo y sin puntos de millar. */
export const paraEditarEuros = (centimos: number): string => {
  const [n, resto] = [Math.floor(Math.abs(centimos) / 100), Math.abs(centimos) % 100]
  return resto ? `${n},${String(resto).padStart(2, '0')}` : String(n)
}

export const MAXIMO = 100_000_000_000

/**
 * De texto a céntimos, sin pasar por decimales. `null` si no es una cantidad mayor que cero.
 * Se admite «12,5», «12.50» y «1.234,56». «1.234» son mil doscientos treinta y cuatro, como se escribe en España.
 */
export function leerEuros(texto: string): number | null {
  const limpio = texto.replace(/[\s€]/g, '')
  const m = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(limpio) ?? /^(\d+)\.(\d{1,2})$/.exec(limpio)
  if (!m) return null
  const centimos = Number(m[1]!.replaceAll('.', '')) * 100 + Number((m[2] ?? '').padEnd(2, '0'))
  return centimos > 0 && centimos <= MAXIMO ? centimos : null
}
