import { aNumero, type Fecha } from './fechas'

// Las fechas sin hora se escriben en UTC: así ninguna zona horaria las mueve de día.
const escribir = (opciones: Intl.DateTimeFormatOptions) => {
  const formato = new Intl.DateTimeFormat('es-ES', { ...opciones, timeZone: 'UTC' })
  return (f: Fecha) => formato.format(aNumero(f) * 86_400_000)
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
  if (n === 0) return 'Hoy'
  if (n === -1) return 'Ayer'
  if (n === 1) return 'Mañana'
  return n < 0 ? `Hace ${-n} días` : `En ${n} días`
}

/** «Mañana, 16:30», «mar, 29 dic». */
export function cuando(f: Fecha, hora: string | null, hoy: Fecha): string {
  const cerca = relativo(f, hoy)
  return `${['Hoy', 'Mañana', 'Ayer'].includes(cerca) ? cerca : diaCorto(f)}${hora ? `, ${hora}` : ''}`
}

export const plural = (n: number, uno: string, varios: string): string => `${n.toLocaleString('es-ES')} ${n === 1 ? uno : varios}`

export const INICIALES = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const
export const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'] as const
