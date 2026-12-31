import type { DatosCopias } from '../ajustes/useCopias'
import type { Evento } from '../calendario/tipos'
import type { Apertura, Contenido, Datos, EnTarjetas } from '../datos/datos'
import type { Habito } from '../habitos/tipos'
import type { Animo, Pendiente } from '../hoy/tipos'
import type { Elemento, ElementoGuardado, Lista } from '../listas/tipos'
import type { Fecha } from '../reloj/fechas'
import { idioma, ponerIdioma, tx, type Idioma } from '../idioma'
import { alArrancar, CLAVE_IDIOMA, idiomaDe, leerIdioma, type Arranque } from '../idioma/elegir'
import { tocaBienvenida } from '../bienvenida/bienvenida'

export type Estado = { clase: 'cargando' } | Apertura

export interface Tienda {
  leer: () => Estado
  suscribir: (f: () => void) => () => void
  /** El último fallo al guardar algo que ya se había enseñado como hecho. */
  leerAviso: () => string | null
  quitarAviso: () => void
  recargar: () => Promise<void>
  /** El de antes de que haya dónde guardarlo. Se guarda en cuanto se pueda, y manda sobre el que traigan los datos. */
  elegirIdioma: (i: Idioma) => void
  // Lo siguiente se ve al instante y se guarda después. Si no se puede guardar, vuelve a lo que hay en el disco y avisa.
  marcar: (id: number, fecha: Fecha, valor: number) => void
  noHecho: (id: number, fecha: Fecha) => void
  apuntar: (idTarjeta: number, fecha: Fecha, valor: number | null) => void
  anotarAnimo: (fecha: Fecha, cambio: Partial<Omit<Animo, 'fecha'>>) => void
  cambiarPendiente: (p: Pendiente) => void
  ajustar: (clave: string, valor: string | null) => void
  /** Uno que ya existe: moverlo, estirarlo o editarlo. */
  cambiarEvento: (e: Evento) => void
  marcarPaso: (id: number, hecho: Fecha | null) => void
  /** Cómo se ve una lista que ya existe: vista, orden, archivada… */
  cambiarLista: (l: Lista) => void
  ordenarListas: (ids: number[]) => void
  ordenarObjetivos: (ids: number[]) => void
  ordenarTarjetas: (orden: EnTarjetas[]) => void
  cambiarElementos: (es: Elemento[]) => void
  borrarElementos: (ids: number[]) => void
  /** Con ese orden, del primero al último. */
  ordenarElementos: (ids: number[]) => void
  /** Deshace un borrado de elementos sueltos. */
  reponerElementos: (es: Elemento[]) => void
  /** Se ven en cuanto están guardados, sin volver a leer todo lo demás. Rechaza la promesa si algo falla. */
  anadirElementos: (es: ElementoGuardado[]) => Promise<Elemento[]>
  /** Lo de las copias no cambia lo que se ve, así que no hace falta releer nada. */
  copias: DatosCopias
  lugar: Pick<Datos, 'lugar' | 'abrirCarpeta' | 'mudanzaVista' | 'salir'>
  // Salen de la app y no cambian ningún dato.
  abrirEnlace: (direccion: string) => Promise<void>
  exportarCsv: (lista: string, texto: string) => Promise<string>
  /** Para lo que puede esperar: guarda, relee y rechaza la promesa si algo falla. */
  hacer: <T>(cambio: (datos: Datos) => Promise<T>) => Promise<T>
  /** Lo mismo desde un botón sin sitio para enseñar el error: si falla, sale el aviso de siempre. */
  intentar: (cambio: (datos: Datos) => Promise<unknown>) => void
}

/** Una copia del mapa con esa clave puesta, o quitada si no hay valor. */
function con<K, V>(mapa: ReadonlyMap<K, V>, clave: K, valor: V | null): Map<K, V> {
  const nuevo = new Map(mapa)
  if (valor === null) nuevo.delete(clave)
  else nuevo.set(clave, valor)
  return nuevo
}

/** Con los nuevos, cada uno una vez y por su número. */
function juntar(elementos: readonly Elemento[], nuevos: readonly Elemento[]): Elemento[] {
  const ids = new Set(nuevos.map((e) => e.id))
  return [...elementos.filter((e) => !ids.has(e.id)), ...nuevos].sort((a, b) => a.id - b.id)
}

const EN_ESPANOL: Arranque = { elegido: null, sistema: 'es', deAntes: false }

export function crearTienda(datos: Datos, arranque: Arranque = EN_ESPANOL): Tienda {
  let estado: Estado = { clase: 'cargando' }
  let { elegido } = arranque
  let porGuardar: Idioma | null = null
  ponerIdioma(alArrancar(arranque))
  /** Los textos cambian antes de avisar: quien pinte después ya los ve. Si los datos no se pueden leer, siguen los de ahora. */
  function hablar(e: Estado): void {
    if (e.clase !== 'lista') return
    elegido = leerIdioma(e.ajustes.get(CLAVE_IDIOMA)) ?? elegido
    ponerIdioma(idiomaDe(e, { ...arranque, elegido }))
  }
  /** El último que se le ha dicho a quien guarda los datos, que también escribe errores. */
  let dicho: Idioma | null = null
  async function decirIdioma(): Promise<void> {
    if (dicho === idioma) return
    dicho = idioma
    // Si no se puede, sus errores saldrán en el otro idioma: no es motivo para no abrir.
    await datos.hablar(idioma).catch(() => undefined)
  }
  let aviso: string | null = null
  /** Sube con cada cambio al instante: si cambia mientras se lee del disco, lo leído ya es antiguo. */
  let cambios = 0
  const oyentes = new Set<() => void>()
  const avisar = () => oyentes.forEach((f) => f())

  async function recargar(): Promise<void> {
    let antes: number
    let leido: Apertura
    await decirIdioma()
    do {
      antes = cambios
      leido = await datos.cargar()
      if (leido.clase === 'lista' && porGuardar) {
        if (leerIdioma(leido.ajustes.get(CLAVE_IDIOMA)) !== porGuardar) {
          await datos.ajustar(CLAVE_IDIOMA, porGuardar)
          leido = await datos.cargar()
        }
        porGuardar = null
      }
      // Una copia de antes de que hubiera idiomas no trae ninguno: se queda el que ya estaba puesto.
      if (leido.clase === 'lista' && elegido && elegido !== 'es' && !leerIdioma(leido.ajustes.get(CLAVE_IDIOMA)) && !tocaBienvenida(leido)) {
        await datos.ajustar(CLAVE_IDIOMA, elegido)
        leido = await datos.cargar()
      }
    } while (antes !== cambios)
    estado = leido
    hablar(estado)
    if (dicho !== idioma) {
      await decirIdioma()
      // Lo que hubiera fallado al abrir se ha contado en el idioma de antes.
      if (leido.clase === 'lista' && leido.avisoCopia) return recargar()
    }
    avisar()
  }

  function alInstante(cambio: (c: Contenido) => Partial<Contenido>, guardar: () => Promise<void>): void {
    if (estado.clase !== 'lista') return
    cambios++
    estado = { ...estado, ...cambio(estado) }
    hablar(estado)
    // Antes de avisar: lo que pida la pantalla al volver a pintarse ya sale en el nuevo.
    void decirIdioma()
    aviso = null
    avisar()
    guardar().catch(async (e: Error) => {
      aviso = tx.estado.noGuardado(e.message)
      avisar()
      await recargar()
    }).catch(() => undefined)
  }
  async function hacer<T>(cambio: (datos: Datos) => Promise<T>): Promise<T> {
    const valor = await cambio(datos)
    await recargar()
    return valor
  }
  const enHabito = (id: number, cambio: (h: Habito) => Habito) => ({ habitos }: Contenido) => ({ habitos: habitos.map((h) => (h.id === id ? cambio(h) : h)) })

  return {
    leer: () => estado,
    leerAviso: () => aviso,
    suscribir(f) {
      oyentes.add(f)
      return () => oyentes.delete(f)
    },
    quitarAviso() {
      aviso = null
      avisar()
    },
    recargar,
    elegirIdioma(i) {
      elegido = i
      porGuardar = i
      ponerIdioma(i)
      void decirIdioma()
      estado = { ...estado }
      avisar()
    },
    marcar(id, fecha, valor) {
      const cambio = (h: Habito): Habito => {
        const noHechos = new Set(h.noHechos)
        if (valor > 0) noHechos.delete(fecha)
        return { ...h, registros: con(h.registros, fecha, valor || null), noHechos }
      }
      alInstante(enHabito(id, cambio), () => datos.marcar(id, fecha, valor))
    },
    noHecho(id, fecha) {
      alInstante(enHabito(id, (h) => ({ ...h, noHechos: new Set(h.noHechos).add(fecha) })), () => datos.noHecho(id, fecha))
    },
    apuntar(id, fecha, valor) {
      alInstante(
        ({ tarjetas }) => ({ tarjetas: tarjetas.map((t) => (t.id === id ? { ...t, apuntes: con(t.apuntes, fecha, valor) } : t)) }),
        () => datos.apuntar(id, fecha, valor),
      )
    },
    anotarAnimo(fecha, cambio) {
      if (estado.clase !== 'lista') return
      const nuevo: Animo = { animo: null, energia: null, nota: '', ...estado.animos.get(fecha), ...cambio, fecha }
      const vacio = nuevo.animo === null && nuevo.energia === null && !nuevo.nota
      alInstante(({ animos }) => ({ animos: con(animos, fecha, vacio ? null : nuevo) }), () => datos.guardarAnimo(nuevo))
    },
    cambiarPendiente(p) {
      alInstante(({ pendientes }) => ({ pendientes: pendientes.map((x) => (x.id === p.id ? p : x)) }), () => datos.guardarPendientes([p]))
    },
    ajustar(clave, valor) {
      alInstante(({ ajustes }) => ({ ajustes: con(ajustes, clave, valor) }), async () => {
        await datos.ajustar(clave, valor)
        // Un aviso de la copia ya leído está en el idioma de antes.
        if (clave === CLAVE_IDIOMA && estado.clase === 'lista' && estado.avisoCopia) await recargar()
      })
    },
    cambiarEvento(e) {
      alInstante(({ eventos }) => ({ eventos: eventos.map((x) => (x.id === e.id ? e : x)) }), async () => void (await datos.guardarEvento(e)))
    },
    marcarPaso(id, hecho) {
      alInstante(
        ({ objetivos }) => ({ objetivos: objetivos.map((o) => (o.pasos.some((p) => p.id === id) ? { ...o, pasos: o.pasos.map((p) => (p.id === id ? { ...p, hecho } : p)) } : o)) }),
        () => datos.marcarPaso(id, hecho),
      )
    },
    cambiarLista(l) {
      alInstante(({ listas }) => ({ listas: listas.map((x) => (x.id === l.id ? l : x)) }), async () => void (await datos.guardarLista(l)))
    },
    ordenarListas(ids) {
      const sitio = new Map(ids.map((id, i) => [id, i + 1]))
      alInstante(({ listas }) => ({ listas: listas.map((l) => ({ ...l, orden: sitio.get(l.id) ?? l.orden })).sort((a, b) => a.orden - b.orden || a.id - b.id) }), () => datos.ordenarListas(ids))
    },
    ordenarObjetivos(ids) {
      const sitio = new Map(ids.map((id, i) => [id, i]))
      alInstante(({ objetivos }) => ({ objetivos: [...objetivos].sort((a, b) => (sitio.get(a.id) ?? ids.length) - (sitio.get(b.id) ?? ids.length)) }), () => datos.ordenarObjetivos(ids))
    },
    ordenarTarjetas(orden) {
      const habito = new Map(orden.flatMap((x, i) => ('habito' in x ? [[x.habito, i + 1] as const] : [])))
      const suelta = new Map(orden.flatMap((x, i) => ('suelta' in x ? [[x.suelta, i + 1] as const] : [])))
      alInstante(
        ({ habitos, tarjetas }) => ({ habitos: habitos.map((h) => (habito.has(h.id) ? { ...h, sitio: habito.get(h.id)! } : h)), tarjetas: tarjetas.map((t) => (suelta.has(t.id) ? { ...t, orden: suelta.get(t.id)! } : t)) }),
        () => datos.ordenarTarjetas(orden),
      )
    },
    copias: datos,
    lugar: datos,
    abrirEnlace: (direccion) => datos.abrirEnlace(direccion),
    exportarCsv: (lista, texto) => datos.exportarCsv(lista, texto),
    cambiarElementos(es) {
      const nuevos = new Map(es.map((e) => [e.id, e]))
      alInstante(({ elementos }) => ({ elementos: elementos.map((e) => nuevos.get(e.id) ?? e) }), async () => void (await datos.guardarElementos(es)))
    },
    borrarElementos(ids) {
      const fuera = new Set(ids)
      alInstante(({ elementos }) => ({ elementos: elementos.filter((e) => !fuera.has(e.id)) }), () => datos.borrarElementos(ids))
    },
    ordenarElementos(ids) {
      const sitio = new Map(ids.map((id, i) => [id, i + 1]))
      alInstante(({ elementos }) => ({ elementos: elementos.map((e) => ((sitio.get(e.id) ?? e.orden) === e.orden ? e : { ...e, orden: sitio.get(e.id)! })) }), () => datos.ordenarElementos(ids))
    },
    reponerElementos(es) {
      alInstante(({ elementos }) => ({ elementos: juntar(elementos, es) }), () => datos.reponer(null, es))
    },
    async anadirElementos(es) {
      const ids = await datos.guardarElementos(es)
      const nuevos = es.map((e, i) => ({ ...e, id: ids[i]! }))
      if (estado.clase === 'lista') {
        cambios++
        estado = { ...estado, elementos: juntar(estado.elementos, nuevos) }
        avisar()
      }
      return nuevos
    },
    hacer,
    intentar(cambio) {
      hacer(cambio).catch((e: Error) => {
        aviso = tx.estado.noGuardado(e.message)
        avisar()
      })
    },
  }
}
