import type { Evento } from '../calendario/tipos'
import type { Apertura, Contenido, Datos } from '../datos/datos'
import type { Habito } from '../habitos/tipos'
import type { Animo, Pendiente } from '../hoy/tipos'
import type { Fecha } from '../reloj/fechas'

export type Estado = { clase: 'cargando' } | Apertura

export interface Tienda {
  leer: () => Estado
  suscribir: (f: () => void) => () => void
  /** El último fallo al guardar algo que ya se había enseñado como hecho. */
  leerAviso: () => string | null
  quitarAviso: () => void
  recargar: () => Promise<void>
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

export function crearTienda(datos: Datos): Tienda {
  let estado: Estado = { clase: 'cargando' }
  let aviso: string | null = null
  /** Sube con cada cambio al instante: si cambia mientras se lee del disco, lo leído ya es antiguo. */
  let cambios = 0
  const oyentes = new Set<() => void>()
  const avisar = () => oyentes.forEach((f) => f())

  async function recargar(): Promise<void> {
    let antes: number
    let leido: Apertura
    do {
      antes = cambios
      leido = await datos.cargar()
    } while (antes !== cambios)
    estado = leido
    avisar()
  }

  function alInstante(cambio: (c: Contenido) => Partial<Contenido>, guardar: () => Promise<void>): void {
    if (estado.clase !== 'lista') return
    cambios++
    estado = { ...estado, ...cambio(estado) }
    aviso = null
    avisar()
    guardar().catch(async (e: Error) => {
      aviso = `No se ha guardado. ${e.message}`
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
      alInstante(({ ajustes }) => ({ ajustes: con(ajustes, clave, valor) }), () => datos.ajustar(clave, valor))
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
    hacer,
    intentar(cambio) {
      hacer(cambio).catch((e: Error) => {
        aviso = `No se ha guardado. ${e.message}`
        avisar()
      })
    },
  }
}
