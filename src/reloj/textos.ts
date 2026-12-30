import { aNumero, type Fecha } from './fechas'
import { idioma, porIdioma, tx } from '../idioma'

// Las fechas sin hora se escriben en UTC: así ninguna zona horaria las mueve de día.
const escribir = (opciones: Intl.DateTimeFormatOptions) => {
  const formatos = porIdioma((locale) => new Intl.DateTimeFormat(locale, { ...opciones, timeZone: 'UTC' }))
  return (f: Fecha) => formatos[idioma].format(aNumero(f) * 86_400_000)
}
/** «miércoles, 23 de diciembre» */
export const fechaLarga = escribir({ weekday: 'long', day: 'numeric', month: 'long' })
/** «23 de diciembre» */
export const diaYMes = escribir({ day: 'numeric', month: 'long' })
/** «23 dic» */
export const diaYMesCorto = escribir({ day: 'numeric', month: 'short' })

/** «mié, 23 dic» */
export const diaCorto = escribir({ weekday: 'short', day: 'numeric', month: 'short' })
/** «diciembre de 2026» */
export const mesYAno = escribir({ month: 'long', year: 'numeric' })
/** «dic» */
export const mesCorto = escribir({ month: 'short' })

/** «Hoy», «Ayer», «Hace 3 días»… */
export function relativo(f: Fecha, hoy: Fecha): string {
  const n = aNumero(f) - aNumero(hoy)
  if (n === 0) return tx.reloj.hoy
  if (n === -1) return tx.reloj.ayer
  if (n === 1) return tx.reloj.manana
  return n < 0 ? tx.reloj.hace(-n) : tx.reloj.dentroDe(n)
}

const esCerca = (f: Fecha, hoy: Fecha) => Math.abs(aNumero(f) - aNumero(hoy)) <= 1
const conHora = (dia: string, hora: string | null) => (hora ? `${dia}, ${hora}` : dia)
/** «Mañana, 16:30», «mar, 29 dic». */
export const cuando = (f: Fecha, hora: string | null, hoy: Fecha): string => conHora(esCerca(f, hoy) ? relativo(f, hoy) : diaCorto(f), hora)
/** «ayer», «hace 3 días»: en mitad de una frase. Los días de la semana llevan mayúscula en inglés, y esto no los toca. */
export const relativoEnFrase = (f: Fecha, hoy: Fecha): string => relativo(f, hoy).toLowerCase()
export const cuandoEnFrase = (f: Fecha, hora: string | null, hoy: Fecha): string => conHora(esCerca(f, hoy) ? relativoEnFrase(f, hoy) : diaCorto(f), hora)

export const plural = (n: number, uno: string, varios: string): string => `${n.toLocaleString('es-ES')} ${n === 1 ? uno : varios}`
