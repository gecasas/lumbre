import type { Apertura, Datos } from '../datos/datos'
import type { Habito } from '../habitos/tipos'
import type { Fecha } from '../reloj/fechas'

export type Estado = { clase: 'cargando' } | Apertura

export interface Tienda {
  leer: () => Estado
  suscribir: (f: () => void) => () => void
  /** El último fallo al guardar algo que ya se había enseñado como hecho. */
  leerAviso: () => string | null
  quitarAviso: () => void
  recargar: () => Promise<void>
  /** Se ve al instante y se guarda después. Si no se puede guardar, vuelve a lo que hay en el disco y avisa. */
  marcar: (id: number, fecha: Fecha, valor: number) => void
  noHecho: (id: number, fecha: Fecha) => void
  /** Para lo que puede esperar: guarda, relee y rechaza la promesa si algo falla. */
  hacer: <T>(cambio: (datos: Datos) => Promise<T>) => Promise<T>
}

export function crearTienda(datos: Datos): Tienda {
  let estado: Estado = { clase: 'cargando' }
  let aviso: string | null = null
  /** Sube con cada marca: si cambia mientras se lee del disco, lo leído ya es antiguo. */
  let marcas = 0
  const oyentes = new Set<() => void>()
  const avisar = () => oyentes.forEach((f) => f())

  async function recargar(): Promise<void> {
    let antes: number
    let leido: Apertura
    do {
      antes = marcas
      leido = await datos.cargar()
    } while (antes !== marcas)
    estado = leido
    avisar()
  }

  function alInstante(id: number, cambio: (h: Habito) => Habito, guardar: () => Promise<void>): void {
    if (estado.clase !== 'lista') return
    marcas++
    estado = { ...estado, habitos: estado.habitos.map((h) => (h.id === id ? cambio(h) : h)) }
    aviso = null
    avisar()
    guardar().catch(async (e: Error) => {
      aviso = `No se ha guardado. ${e.message}`
      avisar()
      await recargar()
    }).catch(() => undefined)
  }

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
      alInstante(
        id,
        (h) => {
          const registros = new Map(h.registros)
          const noHechos = new Set(h.noHechos)
          if (valor > 0) {
            registros.set(fecha, valor)
            noHechos.delete(fecha)
          } else registros.delete(fecha)
          return { ...h, registros, noHechos }
        },
        () => datos.marcar(id, fecha, valor),
      )
    },
    noHecho(id, fecha) {
      alInstante(id, (h) => ({ ...h, noHechos: new Set(h.noHechos).add(fecha) }), () => datos.noHecho(id, fecha))
    },
    async hacer(cambio) {
      const valor = await cambio(datos)
      await recargar()
      return valor
    },
  }
}
