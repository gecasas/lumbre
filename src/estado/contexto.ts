import { createContext, useContext } from 'react'
import type { Habito, Pausa } from '../habitos/tipos'
import type { Fecha } from '../reloj/fechas'
import type { Tienda } from './tienda'

/** El formulario abierto. Mientras hay uno, la app no cambia de día sola. */
export type Dialogo =
  | { cual: 'habito'; id?: number }
  | { cual: 'pausas' }
  | { cual: 'valor'; id: number; dia: Fecha }

export interface Contexto {
  tienda: Tienda
  habitos: readonly Habito[]
  pausas: readonly Pausa[]
  hoy: Fecha
  abrir: (dialogo: Dialogo) => void
}

export const ContextoApp = createContext<Contexto | null>(null)
export function useApp(): Contexto {
  const c = useContext(ContextoApp)
  if (!c) throw new Error('Falta ContextoApp')
  return c
}
