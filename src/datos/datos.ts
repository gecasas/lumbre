import type { Idioma } from '../idioma/formatos'
import type { Config, DatosHabito, Habito, Pausa, TipoHabito } from '../habitos/tipos'
import type { Evento } from '../calendario/tipos'
import type { Vacaciones } from '../fechas/especiales'
import type { Actualizado, CalendarioGoogle, OcultoGoogle, PorReconectar } from '../google/tipos'
import type { Categoria, Limite, Movimiento } from '../dinero/tipos'
import type { Animo, DatosTarjeta, Pendiente, Tarjeta } from '../hoy/tipos'
import type { Elemento, ElementoGuardado, Lista, ListaGuardada } from '../listas/tipos'
import type { Objetivo, Paso } from '../objetivos/tipos'
import type { Fecha } from '../reloj/fechas'

export type ClaseProblema = 'falta' | 'danada' | 'mas_nueva' | 'en_uso' | 'sin_acceso' | 'sin_actualizar' | 'otra_abierta' | 'sin_mudar'

export interface Copia {
  nombre: string
  tipo: 'diaria' | 'a-mano' | 'antes-de-actualizar' | 'antes-de-migrar' | 'antes-de-restaurar' | 'antes-de-importar'
  fecha: string
  bytes: number
}

/** De dónde saldrían los datos al sustituirlos: una copia o el texto de un archivo exportado. */
export type OrigenDatos = { copia: { nombre: string; segunda: boolean } } | { archivo: string }

export interface CarpetaCopias {
  ruta: string
  /** `null` si todavía no hay ninguna. */
  ultima: string | null
  cuantas: number
}
export interface EstadoCopias extends CarpetaCopias {
  /** La otra carpeta. Sin elegir, `ruta` es `null`. */
  segunda: Omit<CarpetaCopias, 'ruta'> & {
    clase: 'sin_elegir' | 'copiando' | 'al_dia' | 'no_disponible' | 'fallo'
    ruta: string | null
    detalle: string | null
  }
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
  eventos: Evento[]
  vacaciones: Vacaciones[]
  movimientos: Movimiento[]
  categorias: Categoria[]
  limites: Limite[]
  objetivos: Objetivo[]
  /** En su orden, también las archivadas. */
  listas: Lista[]
  elementos: Elemento[]
  /** Los de Google. Sus eventos no están aquí: los lleva `src/google/estado.ts`. */
  calendarios: CalendarioGoogle[]
  ocultos: OcultoGoogle[]
}
export const CONTENIDO_VACIO: Contenido = {
  habitos: [], pausas: [], tarjetas: [], animos: new Map(), pendientes: [], ajustes: new Map(), eventos: [], vacaciones: [], movimientos: [], categorias: [], limites: [], objetivos: [], listas: [], elementos: [], calendarios: [], ocultos: [],
}

export type Apertura =
  | (Contenido & {
      clase: 'lista'
      /** Por qué falló la última copia diaria, si falló. */
      avisoCopia: string | null
    })
  /** Solo en la de la Microsoft Store: nada se guarda hasta aceptar. Con `trae`, al hacerlo copia los datos de la de la web. */
  | { clase: 'sin_permiso'; trae: boolean }
  /** No se puede escribir hasta restaurar, importar o empezar de cero. */
  | { clase: 'problema'; problema: ClaseProblema; detalle: string; copias: Copia[] }

export interface HabitoNuevo {
  tipo: TipoHabito
  datos: DatosHabito
  config: Config
  /** Los de «Ya llevaba esta racha», o ninguno. */
  registros: [Fecha, number][]
}

/** Lo de la plantilla. */
export interface Varios {
  habitos: HabitoNuevo[]
  tarjetas: DatosTarjeta[]
}

/** Lo que cambie se guarda junto: o todo o nada. */
export interface CambiosHabito {
  datos?: DatosHabito
  inicio?: Fecha
  config?: Config
}

/** Lo mismo, pero sin número si es nuevo. */
export type Guardado<T> = Omit<T, 'id'> & { id: number | null }
export type PendienteGuardado = Guardado<Pendiente>
export type ObjetivoGuardado = Omit<Guardado<Objetivo>, 'pasos'> & { pasos: Guardado<Paso>[] }
/** Una tarjeta puede ser de un hábito o ir suelta. */
export type EnTarjetas = { habito: number } | { suelta: number }

/** Lo que hay que contar una vez, después de copiar los datos de la Lumbre de la web. */
export interface Mudanza {
  /** La segunda carpeta que usaba la otra. */
  segunda: string | null
  /** Los que hay que volver a conectar. */
  calendarios: string[]
}
/** Lo que se aceptó: qué versión del texto y cuándo, como `2026-12-31T18-05-00`. */
export interface Permiso {
  texto: number
  fecha: string
}
export interface Lugar {
  ruta: string
  permiso: Permiso | null
  mudanza: Mudanza | null
}

export type PausaNueva = Omit<Pausa, 'id'> & { id: number | null }

/**
 * Todo lo que la interfaz puede hacer con los datos. Ni SQL ni Tauri asoman por aquí: cambiar de
 * plataforma es escribir otra implementación. Si algo falla, la promesa se rechaza con un `Error`
 * que se puede enseñar y los datos quedan como estaban.
 */
export interface Datos {
  cargar(): Promise<Apertura>
  /** En qué idioma se dicen los errores que vengan de aquí. Se cambia al momento, sin esperar a lo que se esté guardando. */
  hablar(idioma: Idioma): Promise<void>
  crearHabito(nuevo: HabitoNuevo): Promise<number>
  /** Todos o ninguno. El ajuste, si va, entra con ellos. */
  crearVarios(varios: Varios, ajuste?: readonly [clave: string, valor: string]): Promise<void>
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
  /** Entra todo o nada, también los eventos que salgan de la misma lista. */
  guardarPendientes(lista: PendienteGuardado[], eventos?: Omit<Evento, 'id'>[]): Promise<void>
  borrarPendiente(id: number): Promise<void>
  /** Con `null` vuelve a lo de fábrica. */
  ajustar(clave: string, valor: string | null): Promise<void>
  guardarEvento(evento: Guardado<Evento>): Promise<number>
  borrarEvento(id: number): Promise<void>
  guardarVacaciones(vacaciones: Guardado<Vacaciones>): Promise<number>
  borrarVacaciones(id: number): Promise<void>
  /** Quita el pendiente y crea su evento, las dos cosas o ninguna. */
  pasarACalendario(pendiente: number, evento: Omit<Evento, 'id'>): Promise<number>
  /** Lo deshace: quita el evento y devuelve el pendiente. */
  volverAPendiente(evento: number, pendiente: Omit<Pendiente, 'id'>): Promise<void>
  guardarMovimiento(movimiento: Guardado<Movimiento>): Promise<number>
  borrarMovimiento(id: number): Promise<void>
  guardarCategoria(categoria: Guardado<Categoria>): Promise<number>
  /** Sus movimientos se quedan sin categoría. */
  borrarCategoria(id: number): Promise<void>
  ponerLimite(limite: Limite): Promise<void>
  /** Con sus pasos, en ese orden. Los que falten en la lista se borran. */
  guardarObjetivo(objetivo: ObjetivoGuardado): Promise<number>
  borrarObjetivo(id: number): Promise<void>
  ordenarObjetivos(orden: number[]): Promise<void>
  marcarPaso(id: number, hecho: Fecha | null): Promise<void>
  /** Tal como llega: los campos propios que falten se borran, con lo escrito en ellos. */
  guardarLista(lista: ListaGuardada): Promise<number>
  /** Con todos sus elementos. */
  borrarLista(id: number): Promise<void>
  ordenarListas(orden: number[]): Promise<void>
  duplicarLista(id: number, nombre: string, creada: Fecha, conElementos: boolean): Promise<number>
  /** Todos o ninguno. Devuelve sus números, en el mismo orden. */
  guardarElementos(elementos: ElementoGuardado[]): Promise<number[]>
  borrarElementos(ids: number[]): Promise<void>
  ordenarElementos(orden: number[]): Promise<void>
  /** Deshace un borrado: todo vuelve con su mismo número. La lista solo va si también se borró. */
  reponer(lista: Lista | null, elementos: Elemento[]): Promise<void>
  /** Devuelve la ruta del archivo. */
  exportarCsv(lista: string, texto: string): Promise<string>
  /** En el navegador, y solo páginas http y https. */
  abrirEnlace(direccion: string): Promise<void>
  listarCopias(): Promise<Copia[]>
  /** Las de la segunda carpeta. Vacío si no hay o no está conectada. */
  listarSegunda(): Promise<Copia[]>
  /** Qué calendarios de Google habría que volver a conectar tras restaurar o importar eso. Falla si no sirve. No cambia nada. */
  porReconectar(origen: OrigenDatos): Promise<PorReconectar>
  restaurarCopia(nombre: string, segunda: boolean): Promise<void>
  estadoCopias(): Promise<EstadoCopias>
  /** En las dos carpetas. Si la segunda no puede, lo dice su estado. */
  copiarAhora(): Promise<EstadoCopias>
  /** Abre la ventana del sistema. `null` si se cancela; falla si esa carpeta no puede ser. No cambia nada. */
  elegirSegunda(): Promise<string | null>
  /** Con `null` deja de usarse, sin borrar lo que haya en ella. */
  usarSegunda(ruta: string | null): Promise<EstadoCopias>
  /** Avisa cuando cambia el estado de la segunda carpeta. Devuelve cómo dejar de escuchar. */
  alCambiarCopias(f: () => void): () => void
  /** Comprueba el enlace, lo guarda en el llavero y apunta el calendario. El enlace no vuelve a salir de ahí. */
  conectarGoogle(enlace: string, nombre: string, color: string): Promise<number>
  cambiarEnlaceGoogle(id: number, enlace: string): Promise<void>
  editarGoogle(calendario: CalendarioGoogle): Promise<void>
  /** Con su enlace y lo descargado. `aunqueQuede`, también si el llavero no deja borrarlo. */
  quitarGoogle(id: number, aunqueQuede: boolean): Promise<void>
  /** Vuelve a descargar uno. No rechaza por falta de red: lo dice el resultado. */
  actualizarGoogle(id: number): Promise<Actualizado>
  /** Lo último descargado, en iCal. Vacío si no hay nada. */
  leerGoogle(id: number): Promise<ArrayBuffer>
  /** Cuándo se descargó cada uno, en milisegundos. */
  estadoGoogle(): Promise<[id: number, actualizado: number | null][]>
  ocultarGoogle(oculto: Omit<OcultoGoogle, 'id'>): Promise<number>
  recuperarGoogle(id: number): Promise<void>
  /** Devuelve la ruta del archivo. */
  exportar(): Promise<string>
  /** Sustituye todo, después de guardar una copia. */
  importar(texto: string): Promise<void>
  /** Solo en la versión de la Microsoft Store; en las demás, `null`. */
  lugar(): Promise<Lugar | null>
  /** En el explorador de archivos. */
  abrirCarpeta(): Promise<void>
  /** El aviso de la mudanza no vuelve a salir. */
  mudanzaVista(): Promise<void>
  /** Deja que Lumbre guarde datos en este ordenador, y los abre. */
  aceptar(): Promise<void>
  /** Cierra Lumbre sin guardar nada. */
  salir(): Promise<void>
  /** Vuelve a abrir los datos, después de cerrar la otra Lumbre. */
  reintentar(): Promise<void>
  /** Solo si la base de datos no se puede usar. La vieja se aparta, no se borra. */
  empezarDeCero(): Promise<void>
}
