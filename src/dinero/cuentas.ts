import { aNumero, sumarDias, type Fecha } from '../reloj/fechas'
import { MAXIMO, mostrarEuros } from './euros'
import type { Categoria, Limite, Movimiento } from './tipos'
import { tx, type Textos } from '../idioma'

/** Un mes, `AAAA-MM`. */
export type Mes = string
export const mesDe = (f: Fecha): Mes => f.slice(0, 7)
export function sumarMeses(mes: Mes, n: number): Mes {
  const total = Number(mes.slice(0, 4)) * 12 + Number(mes.slice(5, 7)) - 1 + n
  return `${String(Math.floor(total / 12)).padStart(4, '0')}-${String((total % 12) + 1).padStart(2, '0')}`
}

export interface Balance {
  mes: Mes
  ingresos: number
  /** En positivo. */
  gastos: number
  /** Ingresos menos gastos. */
  balance: number
}

export function balanceDe(movimientos: readonly Movimiento[], mes: Mes): Balance {
  let [ingresos, gastos] = [0, 0]
  for (const m of movimientos) {
    if (mesDe(m.fecha) !== mes) continue
    if (m.centimos > 0) ingresos += m.centimos
    else gastos -= m.centimos
  }
  return { mes, ingresos, gastos, balance: ingresos - gastos }
}

/** La evolución: los `n` meses que acaban en ese, también los que no tienen nada. */
export const evolucion = (movimientos: readonly Movimiento[], mes: Mes, n = 6): Balance[] =>
  Array.from({ length: n }, (_, i) => balanceDe(movimientos, sumarMeses(mes, i + 1 - n)))

export interface Parte {
  /** `null`: sin categoría. */
  categoriaId: number | null
  /** En positivo. */
  centimos: number
  /** De 0 a 1, sobre el total. */
  parte: number
}

/** En qué se va el dinero de un mes, de más a menos. */
export function reparto(movimientos: readonly Movimiento[], mes: Mes): Parte[] {
  const suma = new Map<number | null, number>()
  for (const m of movimientos) if (m.centimos < 0 && mesDe(m.fecha) === mes) suma.set(m.categoriaId, (suma.get(m.categoriaId) ?? 0) - m.centimos)
  const total = [...suma.values()].reduce((a, n) => a + n, 0)
  return [...suma].map(([categoriaId, centimos]) => ({ categoriaId, centimos, parte: centimos / total })).sort((a, b) => b.centimos - a.centimos)
}

/** El límite que valía ese mes, o `null` si no había. */
export const limiteDe = (limites: readonly Limite[], mes: Mes): number | null =>
  limites.reduce<Limite | null>((mejor, l) => (mesDe(l.desde) <= mes && (!mejor || l.desde > mejor.desde) ? l : mejor), null)?.centimos ?? null

export interface NotaDinero {
  /** De 0 a 1. */
  valor: number
  /** Días con cuentas, hasta 30. Con pocos no se puede juzgar. */
  dias: number
  /** Lo gastado en esos 30 días, en positivo. */
  gastado: number
  limite: number
}

/**
 * La nota para la rueda: lo gastado en los últimos 30 días frente al límite de un mes. Dentro del límite es un 1,
 * y baja hasta 0 al gastar el doble. Se miran 30 días y no el mes en curso, porque el día 1 siempre saldría perfecto.
 * Sin límite no hay con qué comparar: `null`, y el eje no sale.
 */
export function notaDinero(movimientos: readonly Movimiento[], limites: readonly Limite[], hoy: Fecha): NotaDinero | null {
  const limite = limiteDe(limites, mesDe(hoy))
  const pasados = movimientos.filter((m) => m.fecha <= hoy)
  if (limite === null || !pasados.length) return null
  const desde = sumarDias(hoy, -29)
  const primero = pasados.reduce((a, m) => (m.fecha < a ? m.fecha : a), hoy)
  const gastado = pasados.reduce((a, m) => (m.fecha >= desde && m.centimos < 0 ? a - m.centimos : a), 0)
  return { valor: Math.max(0, Math.min(1, 2 - gastado / limite)), dias: Math.min(30, aNumero(hoy) - aNumero(primero) + 1), gastado, limite }
}

/** Para empezar sin tener que inventarlas. No se guardan hasta que se usan. */
export const CATEGORIAS_SUGERIDAS: readonly (readonly [id: keyof Textos['dinero']['categorias'], color: string])[] = [
  ['comida', 'menta'], ['casa', 'arena'], ['transporte', 'cielo'], ['ocio', 'rosa'], ['salud', 'coral'], ['ropa', 'azul'], ['estudios', 'ambar'], ['nomina', 'lima'],
]

/** Los días que quedan del mes, contando hoy. */
export const diasQueQuedan = (hoy: Fecha): number => aNumero(`${sumarMeses(mesDe(hoy), 1)}-01`) - aNumero(hoy)

/** La categoría de lo último que se apuntó con ese nombre. Una archivada no se propone. */
export function categoriaParecida(movimientos: readonly Movimiento[], categorias: readonly Categoria[], concepto: string): number | null {
  const buscado = concepto.trim().toLowerCase()
  const id = buscado ? [...movimientos].reverse().find((m) => m.concepto.trim().toLowerCase() === buscado)?.categoriaId : null
  return categorias.some((c) => c.id === id && !c.archivada) ? id! : null
}

/** Lo que falta para el límite de ese mes, o lo que sobra: un mes que no ha llegado aún no ha sobrado. */
export function leerLimite(queda: number, mes: Mes, hoy: Fecha): string {
  const [cuanto, este] = [mostrarEuros(Math.abs(queda)), mesDe(hoy)]
  if (mes === este) return queda < 0 ? tx.dinero.teHasPasado(cuanto) : tx.dinero.teQuedan(cuanto, diasQueQuedan(hoy))
  if (mes > este) return queda < 0 ? tx.dinero.tePasaras(cuanto) : tx.dinero.tendras(cuanto)
  return queda < 0 ? tx.dinero.tePasaste(cuanto) : tx.dinero.sobraron(cuanto)
}

/** El motivo por el que no se puede guardar, o `null`. */
export function problemaMovimiento(m: Omit<Movimiento, 'id'>): string | null {
  if (!m.concepto.trim()) return tx.dinero.sinConcepto
  if (m.concepto.length > 120) return tx.dinero.conceptoLargo
  if (!m.fecha || m.fecha < '1900-01-01') return tx.comun.ponFecha
  if (!Number.isInteger(m.centimos) || m.centimos === 0 || Math.abs(m.centimos) > MAXIMO) return tx.dinero.sinCantidad
  return null
}
