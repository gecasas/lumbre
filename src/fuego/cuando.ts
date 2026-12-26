/** Qué animación toca al cambiar un fuego. Funciones puras: lo de antes, lo de ahora y lo ya visto entran como parámetros. */
import type { FuegoVisto } from '../habitos/ayer'
import { evaluarRango, nivelFuego, NIVELES_FUEGO } from '../habitos/racha'
import type { Habito, Pausa } from '../habitos/tipos'
import { sumarDias, type Fecha } from '../reloj/fechas'

export type Escena = 'encender' | 'apagar' | 'nuevo'

/** De qué nivel sale y a cuál llega. */
export interface Animacion {
  escena: Escena
  desde: number
  hasta: number
  /** Si la llama ya ardía al empezar. */
  prendido: boolean
}

/** Un fuego tal como se veía en un momento. */
export interface Instante {
  dia: Fecha
  hoy: Fecha
  /** Lo apuntado hoy: si no cambia, el fuego ha cambiado por otra cosa (otro día, una pausa…). */
  valor: number
  fuego: FuegoVisto
}

/** El fuego nuevo que se estrena hoy, o 0. El del primer día no sustituye a ninguno: ese se enciende sin más. */
export function nivelEstrenado({ racha, modo }: FuegoVisto): number {
  const nivel = nivelFuego(racha)
  return modo === 'encendido' && nivel > 1 && racha === NIVELES_FUEGO[nivel - 1] ? nivel : 0
}

export function queAnimar(antes: Instante | null, ahora: Instante, tipo: Habito['tipo'], yaVisto: boolean): Animacion | null {
  const { dia, hoy, valor, fuego } = ahora
  if (dia !== hoy) return null
  const hasta = nivelFuego(fuego.racha)
  const estrena = !yaVisto && nivelEstrenado(fuego) > 0
  const nuevo: Animacion = { escena: 'nuevo', desde: hasta - 1, hasta, prendido: tipo === 'dejar' }
  // Recién abierto o recién llegado a hoy: solo lo que se cumple sin marcar nada.
  if (!antes || antes.dia !== dia || antes.hoy !== hoy) return tipo === 'dejar' && estrena ? nuevo : null
  // Empezar o terminar una pausa no cambia lo apuntado: no anima. Marcar durante una, sí.
  if (antes.valor === valor || antes.fuego.modo === fuego.modo) return null
  if (fuego.modo === 'encendido') return estrena ? nuevo : { escena: 'encender', desde: nivelFuego(antes.fuego.racha), hasta, prendido: false }
  if (antes.fuego.modo !== 'encendido') return null
  return { escena: 'apagar', desde: nivelFuego(antes.fuego.racha), hasta, prendido: true }
}

/** Con esto se recuerda qué fuego nuevo se ha enseñado ya: `nivel|fecha`. */
export const claveFuego = (id: number): string => `fuego.${id}`
export const anotarEstreno = (nivel: number, hoy: Fecha): string => `${nivel}|${hoy}`

/** Si ese nivel, u otro mayor, ya se estrenó en esta misma racha. */
export function yaEstrenado(guardado: string | undefined, nivel: number, h: Habito, pausas: readonly Pausa[], hoy: Fecha): boolean {
  const [visto, cuando] = (guardado ?? '').split('|')
  if (!(Number(visto) >= nivel) || !/^\d{4}-\d\d-\d\d$/.test(cuando ?? '')) return false
  // Con un cero en medio, la racha es otra.
  return cuando! >= hoy || evaluarRango(h, pausas, cuando!, sumarDias(hoy, -1), hoy).every((s) => s.racha > 0)
}
