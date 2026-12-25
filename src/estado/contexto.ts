import { createContext, useContext } from 'react'
import type { Contenido } from '../datos/datos'
import type { EventoNuevo } from '../calendario/tipos'
import type { IdSeccion } from '../navegacion/secciones'
import type { Fecha } from '../reloj/fechas'
import type { Tienda } from './tienda'

/** El formulario abierto. Mientras hay uno, la app no cambia de día sola. */
export type Dialogo =
  /** Uno nuevo puede empezar como contador, si se pide desde las tarjetas. */
  | { cual: 'habito'; id?: number; tarjeta?: boolean }
  | { cual: 'tarjeta'; id?: number }
  | { cual: 'plantilla' }
  | { cual: 'ciudad' }
  | { cual: 'vaciar' }
  | { cual: 'pausas' }
  | { cual: 'valor'; id: number; dia: Fecha }
  /** Con texto rápido al pulsar +. En un hueco ya se sabe el día: `nuevo` viene relleno. */
  | { cual: 'evento'; id?: number; nuevo?: EventoNuevo; rapido?: Fecha }
  | { cual: 'movimiento'; id?: number; dia?: Fecha }
  | { cual: 'categorias' }
  | { cual: 'limite' }
  | { cual: 'objetivo'; id?: number }
  | { cual: 'vacaciones'; id?: number }
  | { cual: 'cumple' }

/** Lo que se acaba de hacer, con la forma de volver atrás. */
export interface Aviso {
  texto: string
  deshacer?: () => Promise<unknown> | void
}

export interface Contexto extends Readonly<Contenido> {
  tienda: Tienda
  hoy: Fecha
  abrir: (dialogo: Dialogo) => void
  avisar: (aviso: Aviso) => void
  irASeccion: (seccion: IdSeccion) => void
  /** Va a Hoy y lo enseña zona a zona. */
  verTour: () => void
}

export const ContextoApp = createContext<Contexto | null>(null)
export function useApp(): Contexto {
  const c = useContext(ContextoApp)
  if (!c) throw new Error('Falta ContextoApp')
  return c
}
