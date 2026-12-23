import { invoke } from '@tauri-apps/api/core'
import type { Habito } from '../habitos/tipos'
import type { Fecha } from '../reloj/fechas'
import type { Apertura, Datos } from './datos'

type Invocar = <T>(orden: string, datos?: Record<string, unknown>) => Promise<T>

/** Los registros y los «No lo hice» llegan como listas: es lo único que cambia de forma por el camino. */
type HabitoRecibido = Omit<Habito, 'registros' | 'noHechos'> & { registros: [Fecha, number][]; noHechos: Fecha[] }
type AperturaRecibida =
  | (Omit<Extract<Apertura, { clase: 'lista' }>, 'habitos'> & { habitos: HabitoRecibido[] })
  | Extract<Apertura, { clase: 'problema' }>

/** Las órdenes están en `src-tauri/src/datos/ordenes.rs`. */
export function crearDatosTauri(invocar: Invocar = invoke): Datos {
  let cola: Promise<unknown> = Promise.resolve()
  // De una en una y en orden: si no, dos toques rápidos podrían guardarse al revés.
  function pedir<T>(orden: string, datos?: Record<string, unknown>): Promise<T> {
    const turno = cola.then(() =>
      invocar<T>(orden, datos).catch((e: unknown) => {
        throw e instanceof Error ? e : new Error(String(e))
      }),
    )
    cola = turno.catch(() => undefined)
    return turno
  }

  return {
    async cargar() {
      const r = await pedir<AperturaRecibida>('cargar')
      if (r.clase === 'problema') return r
      return { ...r, habitos: r.habitos.map((h) => ({ ...h, registros: new Map(h.registros), noHechos: new Set(h.noHechos) })) }
    },
    crearHabito: (nuevo) => pedir('crear_habito', { nuevo }),
    editarHabito: (id, cambios) => pedir('editar_habito', { id, cambios }),
    borrarHabito: (id) => pedir('borrar_habito', { id }),
    marcar: (id, fecha, valor) => pedir('marcar', { id, fecha, valor }),
    noHecho: (id, fecha) => pedir('no_hecho', { id, fecha }),
    cambiarPausas: (cambio) => pedir('cambiar_pausas', { cambio }),
    listarCopias: () => pedir('listar_copias'),
    restaurarCopia: (nombre) => pedir('restaurar_copia', { nombre }),
    exportar: () => pedir('exportar'),
    importar: (texto) => pedir('importar', { texto }),
    empezarDeCero: () => pedir('empezar_de_cero'),
  }
}
