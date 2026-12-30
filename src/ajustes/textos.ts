import { fechaLarga } from '../reloj/textos'

/** `2026-12-23T10-15-00` es «miércoles, 23 de diciembre, 10:15». */
export const cuandoCopia = (fecha: string): string => fechaLarga(fecha.slice(0, 10)) + (fecha.length > 10 ? `, ${fecha.slice(11, 16).replace('-', ':')}` : '')
