import { evaluarRango, type Situacion } from '../habitos/racha'
import { unirPausas } from '../habitos/pausas'
import type { Habito, Pausa } from '../habitos/tipos'
import { aFecha, aNumero, type Fecha } from '../reloj/fechas'
import { tx } from '../idioma'

export interface Casilla {
  dia: Fecha
  /** `vacio`: ese día no tocaba nada, o aún no había hábitos. */
  clase: 'dia' | 'pausa' | 'futuro' | 'vacio'
  /** Qué parte de lo que tocaba se cumplió, de 0 a 1. */
  parte: number
  /** Hábitos cumplidos y los que contaban. */
  hechos: number
  tocaban: number
  /** En qué se recayó ese día, de lo que se está dejando. No depende de lo cumplido: un día entero puede tener una. */
  recaidas: readonly string[]
  /** El día cae en una pausa. Si se hizo algo, la clase es `dia` y solo cuenta eso. */
  enPausa: boolean
}
const NINGUNO: readonly string[] = []

// Cada hábito se evalúa una vez: al marcar uno, los demás son los mismos objetos y no se recalculan.
const evaluados = new WeakMap<Habito, { clave: string; pausas: readonly Pausa[]; dias: Situacion[] }>()
function evaluarAno(h: Habito, pausas: readonly Pausa[], desde: Fecha, hasta: Fecha, hoy: Fecha): Situacion[] {
  const clave = `${desde} ${hasta} ${hoy}`
  const guardado = evaluados.get(h)
  if (guardado?.clave === clave && guardado.pausas === pausas) return guardado.dias
  const dias = evaluarRango(h, pausas, desde, hasta, hoy)
  evaluados.set(h, { clave, pausas, dias })
  return dias
}

/**
 * Una casilla por día. «Dejar algo» no suma: se cumple solo, y un día sin apuntar nada parecería bueno.
 * Solo cuenta si ese día no había otra cosa que mirar.
 */
export function casillas(habitos: readonly Habito[], pausas: readonly Pausa[], desde: Fecha, hasta: Fecha, hoy: Fecha): Casilla[] {
  const primero = aNumero(desde)
  const tramos = unirPausas(pausas)
  const porHabito = habitos.map((h) => ({ nombre: h.nombre, dejar: h.tipo === 'dejar', dias: evaluarAno(h, pausas, desde, hasta, hoy) }))
  return Array.from({ length: aNumero(hasta) - primero + 1 }, (_, i) => {
    const n = primero + i
    const dia = aFecha(n)
    const enPausa = dia <= hoy && tramos.some(([a, b]) => a <= n && n <= b)
    const casilla: Casilla = { dia, clase: enPausa ? 'pausa' : 'vacio', parte: 0, hechos: 0, tocaban: 0, recaidas: NINGUNO, enPausa }
    if (dia > hoy) return { ...casilla, clase: 'futuro' }
    const cuentan = porHabito.filter(({ dias }) => dias[i]!.estado === 'hecho' || (dias[i]!.toca && ['pendiente', 'fallo'].includes(dias[i]!.estado)))
    const activos = cuentan.filter((c) => !c.dejar)
    const mirados = activos.length ? activos : cuentan
    const caidas = porHabito.filter(({ dias }) => dias[i]!.recaida).map((h) => h.nombre)
    const recaidas = caidas.length ? caidas : NINGUNO
    if (!mirados.length) return { ...casilla, recaidas }
    const suma = mirados.reduce((a, { dias }) => a + dias[i]!.parte, 0)
    return { ...casilla, clase: 'dia', parte: suma / mirados.length, hechos: mirados.filter(({ dias }) => dias[i]!.estado === 'hecho').length, tocaban: mirados.length, recaidas }
  })
}

/** De 0 (nada) a 4 (todo). El 4 es solo para los días enteros. */
export const tono = (parte: number): number => (parte >= 1 ? 4 : parte >= 0.67 ? 3 : parte >= 0.34 ? 2 : parte > 0 ? 1 : 0)

/** «Gimnasio», «Gimnasio y Leer», «Gimnasio, Leer y 2 más». */
export function enumerar(nombres: readonly string[], caben = 3): string {
  if (nombres.length <= 1) return nombres[0] ?? ''
  const sobran = nombres.length - caben
  const vistos = sobran > 0 ? nombres.slice(0, caben) : nombres.slice(0, -1)
  return tx.comun.y(vistos.join(', '), sobran > 0 ? tx.comun.mas(sobran) : nombres.at(-1)!)
}
/** En qué se recayó un solo día, para cuando se abre. */
export const recaidasEl = (habitos: readonly Habito[], pausas: readonly Pausa[], dia: Fecha, hoy: Fecha): readonly string[] =>
  dia <= hoy ? habitos.filter((h) => evaluarRango(h, pausas, dia, dia, hoy)[0]!.recaida).map((h) => h.nombre) : NINGUNO
