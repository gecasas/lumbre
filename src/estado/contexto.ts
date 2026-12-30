import { createContext, useContext } from 'react'
import type { Contenido } from '../datos/datos'
import type { EventoNuevo } from '../calendario/tipos'
import type { Google, VistaGoogle } from '../google/estado'
import type { Elemento } from '../listas/tipos'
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
  /** Sin `id`, una nueva; con `plantilla`, ya elegida. */
  | { cual: 'lista'; id?: number; plantilla?: string }
  /** `editar` lleva el foco a ese campo. */
  | { cual: 'elemento'; id: number; editar?: string }
  | { cual: 'pegar'; id: number; texto?: string }
  | { cual: 'resumen'; id: number }
  | { cual: 'elegir'; id: number }
  /** Lo que se hizo o se apuntó ese día en las listas. */
  | { cual: 'del-dia'; dia: Fecha }
  /** Todo lo que hay ese día en el calendario, cuando no cabe a la vista. */
  | { cual: 'dia'; dia: Fecha }
  /** Uno de Google, para mirarlo. */
  | { cual: 'google'; id: number }
  /** Sin `id`, un calendario nuevo; con él, solo se le cambia el enlace. */
  | { cual: 'conectar-google'; id?: number }
  | { cual: 'editar-google'; id: number }
  /** Un evento del paisaje ya visto, en el álbum. */
  | { cual: 'ficha'; ficha: string }

/** Lo que se acaba de hacer, con la forma de volver atrás. */
export interface Aviso {
  texto: string
  deshacer?: () => Promise<unknown> | void
  /** Una página que quizá no se haya abierto: ofrece copiar su dirección. */
  enlace?: string
}

export interface Contexto extends Readonly<Contenido> {
  tienda: Tienda
  /** Lo que se ve de Google Calendar. Va aparte de `eventos`: ni se edita ni cuenta para nada más. */
  google: VistaGoogle
  /** Quien lo mantiene al día. */
  cartero: Google
  hoy: Fecha
  abrir: (dialogo: Dialogo) => void
  avisar: (aviso: Aviso) => void
  irASeccion: (seccion: IdSeccion) => void
  /** Abre una lista, o vuelve a la portada con `null`. */
  abrirLista: (id: number | null) => void
  /** Va a su lista y lo enseña, desde cualquier parte. */
  verElemento: (e: Elemento) => void
  /** Va a Hoy y lo enseña zona a zona. */
  verTour: () => void
}

export const ContextoApp = createContext<Contexto | null>(null)
export function useApp(): Contexto {
  const c = useContext(ContextoApp)
  if (!c) throw new Error('Falta ContextoApp')
  return c
}
