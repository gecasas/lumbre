import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import type { Habito } from '../habitos/tipos'
import type { Animo, Tarjeta } from '../hoy/tipos'
import type { Fecha } from '../reloj/fechas'
import type { Apertura, Contenido, Datos } from './datos'

type Invocar = <T>(orden: string, datos?: Record<string, unknown>) => Promise<T>

/** Los mapas y conjuntos llegan como listas: es lo único que cambia de forma por el camino. */
type HabitoRecibido = Omit<Habito, 'registros' | 'noHechos'> & { registros: [Fecha, number][]; noHechos: Fecha[] }
type Recibido = Omit<Contenido, 'habitos' | 'tarjetas' | 'animos' | 'ajustes'> & {
  habitos: HabitoRecibido[]
  tarjetas: (Omit<Tarjeta, 'apuntes'> & { apuntes: [Fecha, number][] })[]
  animos: Animo[]
  ajustes: Record<string, string>
}
type AperturaRecibida =
  | (Recibido & { clase: 'lista'; avisoCopia: string | null })
  | Exclude<Apertura, { clase: 'lista' }>

/** Las órdenes están en `src-tauri/src/datos/ordenes.rs`. */
export function crearDatosTauri(invocar: Invocar = invoke): Datos {
  let cola: Promise<unknown> = Promise.resolve()
  // De una en una y en orden: si no, dos toques rápidos podrían guardarse al revés.
  const sinCola = <T>(orden: string, datos?: Record<string, unknown>): Promise<T> => invocar<T>(orden, datos).catch((e: unknown) => {
    throw e instanceof Error ? e : new Error(String(e))
  })
  function pedir<T>(orden: string, datos?: Record<string, unknown>): Promise<T> {
    const turno = cola.then(() => sinCola<T>(orden, datos))
    cola = turno.catch(() => undefined)
    return turno
  }

  return {
    async cargar() {
      const r = await pedir<AperturaRecibida>('cargar')
      if (r.clase !== 'lista') return r
      return {
        ...r,
        habitos: r.habitos.map((h) => ({ ...h, registros: new Map(h.registros), noHechos: new Set(h.noHechos) })),
        tarjetas: r.tarjetas.map((t) => ({ ...t, apuntes: new Map(t.apuntes) })),
        animos: new Map(r.animos.map((a) => [a.fecha, a])),
        ajustes: new Map(Object.entries(r.ajustes)),
      }
    },
    hablar: (idioma) => sinCola('hablar', { idioma }),
    crearHabito: (nuevo) => pedir('crear_habito', { nuevo }),
    crearVarios: (varios, ajuste) => pedir('crear_varios', { varios, ajuste: ajuste ?? null }),
    editarHabito: (id, cambios) => pedir('editar_habito', { id, cambios }),
    borrarHabito: (id) => pedir('borrar_habito', { id }),
    marcar: (id, fecha, valor) => pedir('marcar', { id, fecha, valor }),
    noHecho: (id, fecha) => pedir('no_hecho', { id, fecha }),
    cambiarPausas: (cambio) => pedir('cambiar_pausas', { cambio }),
    crearTarjeta: (datos) => pedir('crear_tarjeta', { datos }),
    editarTarjeta: (id, datos) => pedir('editar_tarjeta', { id, datos }),
    borrarTarjeta: (id) => pedir('borrar_tarjeta', { id }),
    apuntar: (id, fecha, valor) => pedir('apuntar', { id, fecha, valor }),
    ordenarTarjetas: (orden) => pedir('ordenar_tarjetas', { orden }),
    guardarAnimo: (animo) => pedir('guardar_animo', { animo }),
    guardarPendientes: (lista, eventos = []) => pedir('guardar_pendientes', { lista, eventos: eventos.map((e) => ({ ...e, id: null })) }),
    borrarPendiente: (id) => pedir('borrar_pendiente', { id }),
    ajustar: (clave, valor) => pedir('ajustar', { clave, valor }),
    guardarEvento: (evento) => pedir('guardar_evento', { evento }),
    borrarEvento: (id) => pedir('borrar_evento', { id }),
    guardarVacaciones: (vacaciones) => pedir('guardar_vacaciones', { vacaciones }),
    borrarVacaciones: (id) => pedir('borrar_vacaciones', { id }),
    pasarACalendario: (pendiente, evento) => pedir('pasar_a_calendario', { pendiente, evento: { ...evento, id: null } }),
    volverAPendiente: (evento, pendiente) => pedir('volver_a_pendiente', { evento, pendiente: { ...pendiente, id: null } }),
    guardarMovimiento: (movimiento) => pedir('guardar_movimiento', { movimiento }),
    borrarMovimiento: (id) => pedir('borrar_movimiento', { id }),
    guardarCategoria: (categoria) => pedir('guardar_categoria', { categoria }),
    borrarCategoria: (id) => pedir('borrar_categoria', { id }),
    ponerLimite: (limite) => pedir('poner_limite', { limite }),
    guardarObjetivo: (objetivo) => pedir('guardar_objetivo', { objetivo }),
    borrarObjetivo: (id) => pedir('borrar_objetivo', { id }),
    ordenarObjetivos: (orden) => pedir('ordenar_objetivos', { orden }),
    marcarPaso: (id, hecho) => pedir('marcar_paso', { id, hecho }),
    guardarLista: (lista) => pedir('guardar_lista', { lista }),
    borrarLista: (id) => pedir('borrar_lista', { id }),
    ordenarListas: (orden) => pedir('ordenar_listas', { orden }),
    duplicarLista: (id, nombre, creada, conElementos) => pedir('duplicar_lista', { id, nombre, creada, conElementos }),
    guardarElementos: (elementos) => pedir('guardar_elementos', { elementos }),
    borrarElementos: (ids) => pedir('borrar_elementos', { ids }),
    ordenarElementos: (orden) => pedir('ordenar_elementos', { orden }),
    reponer: (lista, elementos) => pedir('reponer', { lista, elementos }),
    exportarCsv: (lista, texto) => pedir('exportar_csv', { lista, texto }),
    // No toca los datos y puede tardar: lo que se guarde mientras tanto no lo espera.
    abrirEnlace: (direccion) => sinCola('abrir_enlace', { direccion }),
    listarCopias: () => pedir('listar_copias'),
    porReconectar: async (origen) => {
      await cola
      return sinCola('por_reconectar', { origen })
    },
    restaurarCopia: (nombre, segunda) => pedir('restaurar_copia', { nombre, segunda }),
    // Un USB lento, la red o el llavero pueden tardar: nada de esto hace esperar a lo que se guarde mientras tanto.
    listarSegunda: () => sinCola('listar_segunda'),
    estadoCopias: () => sinCola('estado_copias'),
    copiarAhora: async () => {
      // Con lo último ya guardado dentro.
      await cola
      return sinCola('copiar_ahora')
    },
    elegirSegunda: () => sinCola('elegir_segunda'),
    usarSegunda: (ruta) => sinCola('usar_segunda', { ruta }),
    alCambiarCopias(f) {
      const escucha = listen('copias', f)
      return () => void escucha.then((dejar) => dejar())
    },
    conectarGoogle: (enlace, nombre, color) => sinCola('conectar_google', { enlace, nombre, color }),
    cambiarEnlaceGoogle: (id, enlace) => sinCola('cambiar_enlace_google', { id, enlace }),
    quitarGoogle: (id, aunqueQuede) => sinCola('quitar_google', { id, aunqueQuede }),
    actualizarGoogle: (id) => sinCola('actualizar_google', { id }),
    leerGoogle: (id) => sinCola('leer_google', { id }),
    estadoGoogle: () => sinCola('estado_google'),
    editarGoogle: (calendario) => pedir('editar_google', { calendario }),
    ocultarGoogle: (oculto) => pedir('ocultar_google', { oculto: { ...oculto, id: null } }),
    recuperarGoogle: (id) => pedir('recuperar_google', { id }),
    exportar: () => pedir('exportar'),
    importar: (texto) => pedir('importar', { texto }),
    empezarDeCero: () => pedir('empezar_de_cero'),
    lugar: () => sinCola('de_la_tienda'),
    abrirCarpeta: () => sinCola('abrir_carpeta'),
    mudanzaVista: () => pedir('mudanza_vista'),
    aceptar: () => pedir('aceptar'),
    salir: () => sinCola('salir'),
    reintentar: () => pedir('reintentar'),
  }
}
