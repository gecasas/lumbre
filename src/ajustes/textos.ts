import { fechaCompleta, fechaLarga } from '../reloj/textos'

/** `2026-12-23T10-15-00` es «miércoles, 23 de diciembre, 10:15». */
export const cuandoCopia = (fecha: string): string => fechaLarga(fecha.slice(0, 10)) + (fecha.length > 10 ? `, ${fecha.slice(11, 16).replace('-', ':')}` : '')

/** `2026-12-31T18-05-00` es «31 de diciembre de 2026, 18:05». */
export const cuandoPermiso = (fecha: string): string => `${fechaCompleta(fecha.slice(0, 10))}, ${fecha.slice(11, 16).replace('-', ':')}`
