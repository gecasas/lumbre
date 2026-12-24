/** Cuándo sale cada sorpresa. Funciones puras: la fecha, lo que ya salió y el azar entran como parámetros. */
import type { Frecuencia, Momento, Sorpresa } from './sorpresa'

export interface Salida {
  veces: number
  /** `AAAA-MM-DDTHH:MM`, en hora local. */
  primera: string
  ultima: string
}
export type Historial = ReadonlyMap<string, Salida>

const PREFIJO = 'sorpresa.'
export const claveSorpresa = (id: string): string => PREFIJO + id
/** Desde cuándo hay sorpresas: las raras no salen todas el primer día. */
export const CLAVE_DESDE = 'sorpresas.desde'

const dos = (n: number) => String(n).padStart(2, '0')
export const instante = (d: Date): string => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${dos(d.getHours())}:${dos(d.getMinutes())}`
const VALIDO = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/

export function leerHistorial(ajustes: ReadonlyMap<string, string>): Map<string, Salida> {
  const h = new Map<string, Salida>()
  for (const [clave, valor] of ajustes) {
    if (!clave.startsWith(PREFIJO)) continue
    const [veces, primera, ultima] = valor.split('|')
    if (Number(veces) > 0 && VALIDO.test(primera ?? '') && VALIDO.test(ultima ?? '')) h.set(clave.slice(PREFIJO.length), { veces: Number(veces), primera: primera!, ultima: ultima! })
  }
  return h
}
/** Lo que se guarda al verla una vez más. */
export function anotarSalida(antes: Salida | undefined, ahora: Date): string {
  const ya = instante(ahora)
  return `${(antes?.veces ?? 0) + 1}|${antes?.primera ?? ya}|${ya}`
}

const HORA = 3_600_000
const DIA = 24 * HORA
/** Cada cuánto sale una de cada clase, de media. Las de fecha y logro salen cuando les toca. */
const CADA: Record<Frecuencia, number> = { diaria: 22 * HORA, semanal: 7 * DIA, mensual: 30 * DIA, fecha: 0, logro: 0 }
/** Cuánto tarda como poco en repetirse la misma. */
const DESCANSO: Record<Frecuencia, number> = { diaria: 40 * HORA, semanal: 14 * DIA, mensual: 60 * DIA, fecha: 3 * HORA, logro: 5 * DIA }
/** Entre una y otra, sean las que sean, el paisaje está en calma. */
const CALMA = 90 * 60_000
/** Las que solo pasan un día no pueden esperar tanto. */
const CALMA_CORTA = 15 * 60_000
/** Se pregunta una vez por minuto: así no sale nada más abrir la app ni siempre en el mismo momento. */
const OPORTUNIDAD = 1 / 6
/** El Boquerón acude a su señal: entre 3 y 20 minutos después del foco, y no siempre. */
const ACUDE = [3 * 60_000, 20 * 60_000] as const
/** Primero lo que no puede esperar y después lo más raro. */
const TURNO: Frecuencia[] = ['logro', 'fecha', 'mensual', 'semanal', 'diaria']

const ms = (t: string) => new Date(t).getTime()
/** Entre 0,7 y 1,3, siempre lo mismo para la misma fecha: la espera varía, pero no a cada minuto. */
function variacion(texto: string): number {
  let n = 7
  for (const letra of texto) n = (n * 31 + letra.charCodeAt(0)) % 9973
  return 0.7 + 0.6 * (n / 9973)
}

export function elegir(catalogo: readonly Sorpresa[], historial: Historial, desde: string, m: Momento, ahora: Date, azar: () => number): Sorpresa | null {
  const t = ahora.getTime()
  const ultima = (s: Sorpresa) => ms(historial.get(s.id)?.ultima ?? '') || -Infinity
  // Si se atrasa el reloj del equipo, lo del «futuro» cuenta como recién visto.
  const pasado = (s: Sorpresa) => Math.max(0, t - ultima(s))
  const calma = Math.min(...catalogo.map(pasado))
  for (const s of catalogo) {
    const senal = s.trasDe ? historial.get(s.trasDe) : undefined
    if (!senal) continue
    const hace = Math.max(0, t - ms(senal.ultima))
    // Si acude o no se decide con la señal, y no con cada minuto que pasa.
    if (hace < ACUDE[0] || hace > ACUDE[1] || calma < hace || pasado(s) < DESCANSO.diaria || variacion(s.id + senal.ultima) > 1) continue
    if ((s.puede?.(m) ?? true) && azar() < 0.3) return s
  }
  for (const clase of TURNO) {
    const puntual = CADA[clase] === 0
    if (calma < (puntual ? CALMA_CORTA : CALMA)) continue
    const suyas = catalogo.filter((s) => s.frecuencia === clase)
    if (!puntual) {
      const reciente = suyas.reduce((n, s) => Math.max(n, ultima(s)), -Infinity)
      const referencia = Number.isFinite(reciente) ? instante(new Date(reciente)) : desde
      // La primera de cada clase llega antes; una diaria puede salir el primer día.
      const parte = Number.isFinite(reciente) ? 1 : clase === 'diaria' ? 0 : 0.5
      if (t - ms(referencia) < CADA[clase] * variacion(clase + referencia) * parte) continue
    }
    const pueden = suyas.filter((s) => pasado(s) >= DESCANSO[clase] && (s.puede?.(m) ?? true))
    if (!pueden.length) continue
    if (azar() >= (puntual ? 0.5 : OPORTUNIDAD)) return null
    const nuevas = pueden.filter((s) => !historial.has(s.id))
    // Una sin descubrir, o una de las dos que hace más que no salen.
    const entre = nuevas.length ? nuevas : pueden.sort((a, b) => ultima(a) - ultima(b)).slice(0, 2)
    return entre[Math.min(entre.length - 1, Math.floor(azar() * entre.length))]!
  }
  return null
}
