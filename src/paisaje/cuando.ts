/** Cuándo sale cada sorpresa. Funciones puras: la fecha, lo que ya salió y el azar entran como parámetros. */
import { ACUDE, CALMA, COTIDIANO, GRANDES, OPORTUNIDAD, PESO, PESO_FORMA, SENALADOS } from './frecuencias'
import { esGrande, type Momento, type Sorpresa } from './sorpresa'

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
/** Lo que se guarda al verlo una vez más. Con `cadaVez` falso cuenta días, y es `null` si el de hoy ya está. */
export function apuntar(cadaVez: boolean, antes: Salida | undefined, ahora: Date): string | null {
  const ya = instante(ahora)
  if (!cadaVez && antes?.ultima.slice(0, 10) === ya.slice(0, 10)) return null
  return `${(antes?.veces ?? 0) + 1}|${antes?.primera ?? ya}|${ya}`
}
/** Lo cotidiano se apunta una vez al día. */
export const anotarSalida = (s: Sorpresa, antes: Salida | undefined, ahora: Date): string | null => apuntar(esGrande(s), antes, ahora)

const SALIO = 'salida.'
/** Cuándo salió algo grande, se llegara a ver o no. Es para el reparto: si no se vio, no entra en el álbum. */
export const claveSalio = (id: string): string => SALIO + id
/** El historial del álbum, con lo que ha salido sin verse. Eso último lleva cero veces: sigue por descubrir. */
export function leerSalidas(ajustes: ReadonlyMap<string, string>): Map<string, Salida> {
  const h = leerHistorial(ajustes)
  for (const [clave, cuando] of ajustes) {
    if (!clave.startsWith(SALIO) || !VALIDO.test(cuando)) continue
    const id = clave.slice(SALIO.length)
    const visto = h.get(id)
    if (!visto || visto.ultima < cuando) h.set(id, { veces: visto?.veces ?? 0, primera: visto?.primera ?? cuando, ultima: cuando })
  }
  return h
}

const ms = (t: string) => new Date(t).getTime()
/** Entre 0,7 y 1,3, siempre lo mismo para la misma fecha: la espera varía, pero no a cada minuto. */
function variacion(texto: string): number {
  let n = 7
  for (const letra of texto) n = (n * 31 + letra.charCodeAt(0)) % 9973
  return 0.7 + 0.6 * (n / 9973)
}
/** Uno de la lista; cuanto más pesa, más sale. */
function sortear<T>(lista: readonly T[], peso: (x: T, i: number) => number, azar: () => number): T | undefined {
  const pesos = lista.map(peso)
  let n = azar() * pesos.reduce((a, b) => a + b, 0)
  return lista.find((_, i) => (n -= pesos[i]!) < 0) ?? lista.at(-1)
}

export function elegirForma(s: Sorpresa, m: Momento, azar: () => number): number {
  if (!s.formas) return 0
  return s.formaDe?.(m) ?? sortear(s.formas.map((_, i) => i), (i) => PESO_FORMA[s.id]?.[i] ?? 1, azar) ?? 0
}

const puede = (s: Sorpresa, m: Momento) => s.puede?.(m) ?? true
const descubierta = (h: Historial, s: Sorpresa) => (h.get(s.id)?.veces ?? 0) > 0

/** Lo grande que toca ahora, o nada, que es lo normal. Se pregunta una vez por minuto. */
export function elegirGrande(catalogo: readonly Sorpresa[], historial: Historial, desde: string, m: Momento, ahora: Date, azar: () => number): Sorpresa | null {
  const grandes = catalogo.filter(esGrande)
  const t = ahora.getTime()
  const hoy = instante(ahora).slice(0, 10)
  const ultimas = new Map(grandes.map((s) => {
    const cuando = historial.get(s.id)?.ultima
    return [s.id, cuando ? ms(cuando) : -Infinity]
  }))
  const ultima = (s: Sorpresa) => ultimas.get(s.id) ?? -Infinity
  // Si se atrasa el reloj del equipo, lo del «futuro» cuenta como recién visto.
  const pasado = (s: Sorpresa) => Math.max(0, t - ultima(s))
  const calma = Math.min(...grandes.map(pasado))
  const delReparto = grandes.filter((s) => !s.aPeticion)
  const deHoy = (nivel: string) => delReparto.filter((s) => s.nivel === nivel && historial.get(s.id)?.ultima.startsWith(hoy)).length

  // Primero, lo que no puede esperar.
  for (const nivel of ['logro', 'fecha'] as const) {
    if (calma < SENALADOS.calma) break
    const pueden = delReparto.filter((s) => s.nivel === nivel && pasado(s) >= SENALADOS[nivel].descanso && puede(s, m))
    if (pueden.length) return azar() < 0.5 ? pueden.sort((a, b) => ultima(a) - ultima(b))[0]! : null
  }
  if (deHoy('raro') < GRANDES.raro.alDia)
    for (const s of delReparto) {
      const senal = s.trasDe ? historial.get(s.trasDe) : undefined
      if (!senal) continue
      const hace = Math.max(0, t - ms(senal.ultima))
      // Si acude o no se decide con la señal, y no con cada minuto que pasa.
      if (hace < ACUDE[0] || hace > ACUDE[1] || calma < hace || pasado(s) < GRANDES.raro.descanso || variacion(s.id + senal.ultima) > 1) continue
      if (puede(s, m) && azar() < 0.3) return s
    }
  if (calma < CALMA) return null
  for (const nivel of ['muy-raro', 'raro'] as const) {
    const { cada, descanso, alDia } = GRANDES[nivel]
    if (deHoy(nivel) >= alDia) continue
    const suyas = delReparto.filter((s) => s.nivel === nivel)
    const reciente = suyas.reduce((n, s) => Math.max(n, ultima(s)), -Infinity)
    const referencia = Number.isFinite(reciente) ? instante(new Date(reciente)) : desde
    // El primero de cada nivel llega antes.
    if (t - ms(referencia) < cada * variacion(nivel + referencia) * (Number.isFinite(reciente) ? 1 : 0.5)) continue
    const pueden = suyas.filter((s) => pasado(s) >= descanso && puede(s, m))
    if (!pueden.length) continue
    if (azar() >= OPORTUNIDAD) return null
    // Mejor lo que falta por descubrir, y después lo que hace más que no sale.
    return sortear(pueden, (s) => (PESO[s.id] ?? 1) * (descubierta(historial, s) ? Math.min(4, pasado(s) / descanso) : 5), azar) ?? null
  }
  return null
}

/** Lo de hoy, en la memoria: lo cotidiano no se apunta cada vez. */
export interface Rato {
  /** A partir de cuándo puede salir el siguiente. */
  siguiente: number
  /** Cuándo salió cada uno por última vez. */
  vistos: ReadonlyMap<string, number>
}
const entre = ([a, b]: readonly [number, number], azar: () => number) => a + (b - a) * azar()
export const alEmpezar = (ahora: number, azar: () => number): Rato => ({ siguiente: ahora + entre(COTIDIANO.primero, azar), vistos: new Map() })
export const alSalir = (r: Rato, s: Sorpresa, ahora: number, azar: () => number): Rato => ({ siguiente: ahora + entre(COTIDIANO.entre, azar), vistos: new Map(r.vistos).set(s.id, ahora) })

/** Lo pequeño que toca ahora. `enMarcha`, lo que se está viendo. */
export function elegirPequeno(catalogo: readonly Sorpresa[], enMarcha: readonly Sorpresa[], r: Rato, historial: Historial, m: Momento, ahora: number, azar: () => number): Sorpresa | null {
  // Mientras pasa algo grande, que se mire eso.
  if (ahora < r.siguiente || enMarcha.length >= COTIDIANO.aLaVez || enMarcha.some(esGrande)) return null
  const pueden = catalogo.filter((s) => !esGrande(s) && !s.aPeticion && !enMarcha.some((x) => x.zona === s.zona) && ahora - (r.vistos.get(s.id) ?? -Infinity) >= COTIDIANO.descanso && puede(s, m))
  return sortear(pueden, (s) => (PESO[s.id] ?? 1) * (s.deTemporada ? COTIDIANO.deTemporada : 1) * (descubierta(historial, s) ? 1 : 1.5), azar) ?? null
}
