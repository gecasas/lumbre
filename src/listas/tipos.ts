import type { Fecha } from '../reloj/fechas'

/** Los campos de siempre, en el orden en que se enseñan. */
export const CAMPOS = ['estado', 'nota', 'hecho', 'favorito', 'comentario', 'ubicacion', 'precio', 'enlace', 'etiquetas'] as const
export type CampoFijo = (typeof CAMPOS)[number]
export type Estado = 'pendiente' | 'curso' | 'hecho'
export type Escala = 'estrellas' | 'diez'
export type Orden = 'apuntado' | 'hecho' | 'nota' | 'nombre' | 'propio'
export type TipoCampo = 'texto' | 'numero' | 'fecha' | 'si_no' | 'opciones'
export const ICONOS_LISTA = ['cine', 'tele', 'libro', 'mando', 'cubiertos', 'maleta', 'regalo', 'papel', 'musica', 'copa', 'planta', 'corazon', 'bombilla', 'casa'] as const
export type IconoLista = (typeof ICONOS_LISTA)[number]

/** Un campo propio de una lista. */
export interface Campo {
  id: number
  nombre: string
  tipo: TipoCampo
  opciones: string[]
  activo: boolean
}

export interface Lista {
  id: number
  nombre: string
  icono: string
  color: string
  orden: number
  archivada: boolean
  creada: Fecha
  escala: Escala
  estadoPendiente: string
  /** Vacío si no se usa. */
  estadoCurso: string
  estadoHecho: string
  /** Con qué estado se apunta algo nuevo. */
  alAnadir: Estado
  vista: 'compacta' | 'fichas'
  ordenar: Orden
  alReves: boolean
  /** Los de siempre que usa. Quitar uno lo oculta, no borra lo escrito. */
  campos: CampoFijo[]
  propios: Campo[]
}

export interface Elemento {
  id: number
  listaId: number
  nombre: string
  orden: number
  /** El día en que se apuntó. Se pone solo. */
  apuntado: Fecha
  comentario: string
  /** De 0 a 100, se vea como se vea. */
  nota: number | null
  estado: Estado
  /** El día en que se hizo de verdad. */
  hecho: Fecha | null
  ubicacion: string
  /** En céntimos. */
  precio: number | null
  enlace: string
  etiquetas: string[]
  favorito: boolean
  /** Lo escrito en los campos propios, por su número. También los que no se ven. */
  valores: Readonly<Record<number, string>>
}

type SinId<T> = Omit<T, 'id'> & { id: number | null }
export type CampoGuardado = SinId<Campo>
export type ListaGuardada = Omit<SinId<Lista>, 'propios'> & { propios: CampoGuardado[] }
export type ElementoGuardado = SinId<Elemento>
