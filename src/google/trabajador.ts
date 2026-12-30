/** El otro hilo: lee los calendarios sin que la interfaz lo note. Guarda lo leído para no repetirlo al cambiar de mes. */
import { expandirVarios, leer, type Leido, type Rango } from './leer'
import type { Ocurrencia } from './tipos'

export interface Encargo {
  clave: string
  /** Sin texto, el mismo de la última vez. */
  texto: ArrayBuffer | null
  rangos: Rango[]
  zona: string
}
/** `igual`: sale lo mismo que la vez anterior, así que no hay nada que repintar. */
export type Respuesta = { ocurrencias: Ocurrencia[] } | { igual: true } | { fallo: true }

export function crearTaller() {
  const leidos = new Map<string, Leido>()
  const ultimas = new Map<string, string>()
  return {
    atender({ clave, texto, rangos, zona }: Encargo): Respuesta {
      try {
        const leido = texto ? leer(new TextDecoder().decode(texto)) : leidos.get(clave)
        if (!leido) return { fallo: true }
        const ocurrencias = expandirVarios(leido, rangos, zona)
        leidos.set(clave, leido)
        const huella = JSON.stringify(ocurrencias)
        if (ultimas.get(clave) === huella) return { igual: true }
        ultimas.set(clave, huella)
        return { ocurrencias }
      } catch {
        return { fallo: true }
      }
    },
    olvidar(clave: string) {
      leidos.delete(clave)
      ultimas.delete(clave)
    },
  }
}

// En los tests no hay otro hilo.
if (typeof document === 'undefined' && typeof postMessage === 'function') {
  const taller = crearTaller()
  addEventListener('message', (e: MessageEvent<Encargo | { olvidar: string }>) => {
    if ('olvidar' in e.data) taller.olvidar(e.data.olvidar)
    else postMessage(taller.atender(e.data))
  })
}
