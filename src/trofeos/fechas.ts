import { tx } from '../idioma'
import type { Salida } from '../paisaje/cuando'
import { diaYMes, diaYMesCorto } from '../reloj/textos'
import { cuentaVeces, type Ficha } from './fichas'

const ano = (cuando: string) => cuando.slice(0, 4)
/** «3 may 2026» */
export const fechaCorta = (cuando: string): string => `${diaYMesCorto(cuando.slice(0, 10))} ${ano(cuando)}`
/** «3 de mayo de 2026, a las 18:40» */
export const fechaYHora = (cuando: string): string => tx.album.cuando(diaYMes(cuando.slice(0, 10)), ano(cuando), cuando.slice(11, 16))
/** Lo de todos los días se cuenta por días: es como se ha apuntado siempre. */
export const vistoVeces = (f: Ficha, s: Salida): string => (cuentaVeces(f) ? tx.album.veces(s.veces) : tx.album.enDias(s.veces))
