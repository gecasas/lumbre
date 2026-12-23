import { createContext, useContext } from 'react'
import type { Contenido } from '../datos/datos'
import type { Fecha } from '../reloj/fechas'
import type { Tienda } from './tienda'

/** El formulario abierto. Mientras hay uno, la app no cambia de día sola. */
export type Dialogo =
  /** Uno nuevo puede empezar como contador, si se pide desde las tarjetas. */
  | { cual: 'habito'; id?: number; tarjeta?: boolean }
  | { cual: 'tarjeta'; id?: number }
  | { cual: 'vaciar' }
  | { cual: 'pausas' }
  | { cual: 'valor'; id: number; dia: Fecha }

export interface Contexto extends Readonly<Contenido> {
  tienda: Tienda
  hoy: Fecha
  abrir: (dialogo: Dialogo) => void
}

export const ContextoApp = createContext<Contexto | null>(null)
export function useApp(): Contexto {
  const c = useContext(ContextoApp)
  if (!c) throw new Error('Falta ContextoApp')
  return c
}
