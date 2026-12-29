import { mesDe, sumarMeses, type Mes } from '../dinero/cuentas'
import type { Fecha } from '../reloj/fechas'
import { estadosDe, estadoVisible, etiquetasDe, fechaHecho, usa } from './campos'
import type { Elemento, Estado, Lista } from './tipos'

export interface Resumen {
  total: number
  /** Vacío si la lista no usa estados. */
  estados: { estado: Estado; nombre: string; cuantos: number }[]
  /** `null` si no usa notas o aún no hay ninguna. La media, de 0 a 100. */
  nota: { media: number; cuantas: number } | null
  /** Los mejor puntuados. Vacío si no hay notas. */
  mejores: Elemento[]
  /** Los últimos doce meses, o vacío si no pasó nada en ellos. */
  meses: { mes: Mes; cuantos: number }[]
  /** Qué cuentan los meses. */
  porHecho: boolean
  precio: { total: number; media: number; cuantos: number } | null
  favoritos: number | null
  etiquetas: { etiqueta: string; veces: number }[]
}

const MEJORES = 5
/** Solo lo que tiene sentido con los campos de esa lista. */
export function resumir(l: Lista, elementos: readonly Elemento[], hoy: Fecha): Resumen {
  const notas = usa(l, 'nota') ? elementos.filter((e) => e.nota !== null) : []
  const precios = usa(l, 'precio') ? elementos.filter((e) => e.precio !== null) : []
  const suma = (cosas: readonly Elemento[], f: (e: Elemento) => number) => cosas.reduce((a, e) => a + f(e), 0)
  const porHecho = usa(l, 'hecho') && elementos.some((e) => fechaHecho(l, e) !== null)
  const cuenta = new Map<Mes, number>()
  for (const e of elementos) {
    const f = porHecho ? fechaHecho(l, e) : e.apuntado
    if (f) cuenta.set(mesDe(f), (cuenta.get(mesDe(f)) ?? 0) + 1)
  }
  const meses = Array.from({ length: 12 }, (_, i) => sumarMeses(mesDe(hoy), i - 11)).map((mes) => ({ mes, cuantos: cuenta.get(mes) ?? 0 }))
  return {
    total: elementos.length,
    estados: usa(l, 'estado') ? estadosDe(l).map(([estado, nombre]) => ({ estado, nombre, cuantos: elementos.filter((e) => estadoVisible(l, e) === estado).length })) : [],
    nota: notas.length ? { media: suma(notas, (e) => e.nota!) / notas.length, cuantas: notas.length } : null,
    mejores: [...notas].sort((a, b) => b.nota! - a.nota! || Number(b.favorito) - Number(a.favorito) || b.id - a.id).slice(0, MEJORES),
    meses: meses.some((m) => m.cuantos) ? meses : [],
    porHecho,
    precio: precios.length ? { total: suma(precios, (e) => e.precio!), media: Math.round(suma(precios, (e) => e.precio!) / precios.length), cuantos: precios.length } : null,
    favoritos: usa(l, 'favorito') ? elementos.filter((e) => e.favorito).length : null,
    etiquetas: usa(l, 'etiquetas') ? etiquetasDe(elementos).slice(0, 6) : [],
  }
}

/** De dónde elige «Elige por mí»: los pendientes, o todos si la lista no usa estados. */
export const candidatos = (l: Lista, elementos: readonly Elemento[]): Elemento[] => (usa(l, 'estado') ? elementos.filter((e) => estadoVisible(l, e) === 'pendiente') : [...elementos])
/** `azar`, de 0 a 1 sin llegar. Si hay más de uno, no repite el anterior. */
export function elegir(entre: readonly Elemento[], azar: number, anterior?: number): Elemento | null {
  const otros = entre.length > 1 ? entre.filter((e) => e.id !== anterior) : entre
  return otros[Math.floor(azar * otros.length)] ?? null
}

export interface DelDia { lista: Lista; elemento: Elemento; que: 'hecho' | 'apuntado' }
/** Lo que se hizo o se apuntó ese día. Cada cosa una vez, y lo hecho delante. Lo archivado no sale. */
export function delDia(listas: readonly Lista[], elementos: readonly Elemento[], dia: Fecha): DelDia[] {
  const vivas = new Map(listas.filter((l) => !l.archivada).map((l) => [l.id, l]))
  const salida: DelDia[] = []
  for (const elemento of elementos) {
    if (elemento.hecho !== dia && elemento.apuntado !== dia) continue
    const lista = vivas.get(elemento.listaId)
    if (!lista) continue
    if (fechaHecho(lista, elemento) === dia) salida.push({ lista, elemento, que: 'hecho' })
    else if (elemento.apuntado === dia) salida.push({ lista, elemento, que: 'apuntado' })
  }
  return salida.sort((a, b) => Number(a.que === 'apuntado') - Number(b.que === 'apuntado') || a.elemento.id - b.elemento.id)
}
