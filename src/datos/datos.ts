import type { Config, DatosHabito, Habito, Pausa, TipoHabito } from '../habitos/tipos'
import type { Animo, DatosTarjeta, Pendiente, Tarjeta } from '../hoy/tipos'
import type { Fecha } from '../reloj/fechas'

export type ClaseProblema = 'falta' | 'danada' | 'mas_nueva' | 'en_uso' | 'sin_acceso'

export interface Copia {
  nombre: string
  tipo: 'diaria' | 'antes-de-migrar' | 'antes-de-restaurar' | 'antes-de-importar'
  fecha: string
  bytes: number
}

/** Todo lo que se enseña, ya en la memoria. */
export interface Contenido {
  habitos: Habito[]
  pausas: Pausa[]
  tarjetas: Tarjeta[]
  animos: ReadonlyMap<Fecha, Animo>
  pendientes: Pendiente[]
  /** Solo lo que no está como de fábrica. */
  ajustes: ReadonlyMap<string, string>
}

export type Apertura =
  | (Contenido & {
      clase: 'lista'
      /** Por qué falló la última copia diaria, si falló. */
      avisoCopia: string | null
    })
  /** No se puede escribir hasta restaurar, importar o empezar de cero. */
  | { clase: 'problema'; problema: ClaseProblema; detalle: string; copias: Copia[] }

export interface HabitoNuevo {
  tipo: TipoHabito
  datos: DatosHabito
  config: Config
  /** Los de «Ya llevaba esta racha», o ninguno. */
  registros: [Fecha, number][]
}

/** Lo que cambie se guarda junto: o todo o nada. */
export interface CambiosHabito {
  datos?: DatosHabito
  inicio?: Fecha
  config?: Config
}

export type PendienteGuardado = Omit<Pendiente, 'id'> & { id: number | null }
/** Una tarjeta puede ser de un hábito o ir suelta. */
export type EnTarjetas = { habito: number } | { suelta: number }

export type PausaNueva = Omit<Pausa, 'id'> & { id: number | null }

/**
 * Todo lo que la interfaz puede hacer con los datos. Ni SQL ni Tauri asoman por aquí: cambiar de
 * plataforma es escribir otra implementación. Si algo falla, la promesa se rechaza con un `Error`
 * que se puede enseñar y los datos quedan como estaban.
 */
export interface Datos {
  cargar(): Promise<Apertura>
  crearHabito(nuevo: HabitoNuevo): Promise<number>
  editarHabito(id: number, cambios: CambiosHabito): Promise<void>
  /** Con todo su historial. Archivar es un cambio de configuración. */
  borrarHabito(id: number): Promise<void>
  /** Fija el valor del día; con 0, quita la marca. */
  marcar(id: number, fecha: Fecha, valor: number): Promise<void>
  /** Recuerda un «No lo hice». Marcar ese día lo olvida. */
  noHecho(id: number, fecha: Fecha): Promise<void>
  cambiarPausas(cambio: { guardar?: PausaNueva[]; borrar?: number[] }): Promise<void>
  crearTarjeta(datos: DatosTarjeta): Promise<number>
  editarTarjeta(id: number, datos: DatosTarjeta): Promise<void>
  /** Con todos sus apuntes. */
  borrarTarjeta(id: number): Promise<void>
  /** Con `null` se quita el apunte; el cero se guarda. */
  apuntar(id: number, fecha: Fecha, valor: number | null): Promise<void>
  ordenarTarjetas(orden: EnTarjetas[]): Promise<void>
  /** Sin nada anotado, el día se queda sin fila. */
  guardarAnimo(animo: Animo): Promise<void>
  /** Entran todos o ninguno. */
  guardarPendientes(lista: PendienteGuardado[]): Promise<void>
  borrarPendiente(id: number): Promise<void>
  /** Con `null` vuelve a lo de fábrica. */
  ajustar(clave: string, valor: string | null): Promise<void>
  listarCopias(): Promise<Copia[]>
  restaurarCopia(nombre: string): Promise<void>
  /** Devuelve la ruta del archivo. */
  exportar(): Promise<string>
  /** Sustituye todo, después de guardar una copia. */
  importar(texto: string): Promise<void>
  /** Solo si la base de datos no se puede usar. La vieja se aparta, no se borra. */
  empezarDeCero(): Promise<void>
}
