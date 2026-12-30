import type { Encargo, Respuesta } from './trabajador'

/** Más que esto es un calendario imposible de leer. */
const LIMITE = 30_000

export interface Lector {
  /** Nunca se rechaza. */
  pedir: (encargo: Encargo) => Promise<Respuesta>
  olvidar: (clave: string) => void
}

/** El hilo se crea con el primer calendario: quien no use Google no lo tiene. Los encargos van de uno en uno. */
export function crearLector(): Lector {
  let hilo: Worker | null = null
  let cola: Promise<unknown> = Promise.resolve()
  const parar = () => {
    hilo?.terminate()
    hilo = null
  }
  const hacer = (encargo: Encargo) => new Promise<Respuesta>((resolver) => {
    hilo ??= new Worker(new URL('./trabajador.ts', import.meta.url), { type: 'module' })
    const acabar = (r: Respuesta) => {
      clearTimeout(limite)
      resolver(r)
    }
    // Uno que se atasca no deja a los demás esperando: se empieza con otro hilo.
    const romper = () => {
      parar()
      acabar({ fallo: true })
    }
    const limite = setTimeout(romper, LIMITE)
    hilo.onmessage = (e: MessageEvent<Respuesta>) => acabar(e.data)
    hilo.onerror = romper
    hilo.postMessage(encargo, encargo.texto ? [encargo.texto] : [])
  })
  return {
    pedir(encargo) {
      const turno = cola.then(() => hacer(encargo)).catch((): Respuesta => ({ fallo: true }))
      cola = turno
      return turno
    },
    olvidar: (clave) => hilo?.postMessage({ olvidar: clave }),
  }
}
