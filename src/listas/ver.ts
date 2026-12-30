import { llano, estadoVisible, fechaHecho, propiosActivos, usa } from './campos'
import type { Elemento, Estado, Lista, Orden } from './tipos'
import { idioma, porIdioma, tx } from '../idioma'

export interface Filtro {
  texto: string
  estado: Estado | null
  etiqueta: string | null
  /** De esa nota para arriba, o lo que está sin puntuar. */
  nota: number | 'sin' | null
  favoritos: boolean
}
export const SIN_FILTRO: Filtro = { texto: '', estado: null, etiqueta: null, nota: null, favoritos: false }
export const hayFiltro = (f: Filtro): boolean => f.estado !== null || f.etiqueta !== null || f.nota !== null || f.favoritos

/** Todo lo que se lee de un elemento en su lista. Lo de los campos ocultos no se busca: no se entendería por qué sale. */
const textoDe = (l: Lista, e: Elemento): string =>
  llano([e.nombre, usa(l, 'comentario') && e.comentario, usa(l, 'ubicacion') && e.ubicacion, usa(l, 'etiquetas') && e.etiquetas.join(' '), ...propiosActivos(l).filter((c) => c.tipo === 'texto' || c.tipo === 'opciones').map((c) => e.valores[c.id])].filter(Boolean).join(' '))

/** Con todas las palabras, en cualquier orden y sin mirar tildes. */
export function filtrar(l: Lista, elementos: readonly Elemento[], f: Filtro): Elemento[] {
  const palabras = llano(f.texto).split(' ').filter(Boolean)
  const etiqueta = f.etiqueta === null ? null : llano(f.etiqueta)
  return elementos.filter((e) => {
    if (f.favoritos && usa(l, 'favorito') && !e.favorito) return false
    if (f.estado && usa(l, 'estado') && estadoVisible(l, e) !== f.estado) return false
    if (f.nota !== null && usa(l, 'nota') && (f.nota === 'sin' ? e.nota !== null : e.nota === null || e.nota < f.nota)) return false
    if (etiqueta !== null && usa(l, 'etiquetas') && !e.etiquetas.some((t) => llano(t) === etiqueta)) return false
    if (!palabras.length) return true
    const texto = textoDe(l, e)
    return palabras.every((p) => texto.includes(p))
  })
}

const NOMBRES = porIdioma((locale) => new Intl.Collator(locale, { numeric: true, sensitivity: 'base' }))
/** Los órdenes que tienen sentido en esa lista. */
export const ordenesDe = (l: Lista): [Orden, string][] =>
  ([['apuntado', tx.listas.ordenes.apuntado], usa(l, 'hecho') && ['hecho', tx.listas.campos.hecho], usa(l, 'nota') && ['nota', tx.listas.campos.nota], ['nombre', tx.comun.nombre], ['propio', tx.listas.ordenes.propio]] as ([Orden, string] | false)[]).filter((x) => x !== false)
/** El que se usa de verdad: si se quitó su campo, el de siempre. */
export const ordenVisible = (l: Lista): Orden => (ordenesDe(l).some(([o]) => o === l.ordenar) ? l.ordenar : 'apuntado')

/** Lo que no tiene ese dato va siempre al final, también al revés. */
export function ordenar(l: Lista, elementos: readonly Elemento[]): Elemento[] {
  const orden = ordenVisible(l)
  const signo = l.alReves ? -1 : 1
  const texto = (a: string | null, b: string | null) => (a === b ? 0 : a === null ? 1 : b === null ? -1 : (a < b ? 1 : -1) * signo)
  const numero = (a: number | null, b: number | null) => (a === b ? 0 : a === null ? 1 : b === null ? -1 : (b - a) * signo)
  const nuevo = (a: Elemento, b: Elemento) => (a.apuntado === b.apuntado ? b.id - a.id : a.apuntado < b.apuntado ? 1 : -1)
  const comparar: Record<Orden, (a: Elemento, b: Elemento) => number> = {
    apuntado: (a, b) => nuevo(a, b) * signo,
    hecho: (a, b) => texto(fechaHecho(l, a), fechaHecho(l, b)) || nuevo(a, b),
    nota: (a, b) => numero(a.nota, b.nota) || nuevo(a, b),
    nombre: (a, b) => NOMBRES[idioma].compare(a.nombre, b.nombre) * signo || a.id - b.id,
    propio: (a, b) => (a.orden - b.orden || a.id - b.id) * signo,
  }
  return [...elementos].sort(comparar[orden])
}

export interface Hallazgo { lista: Lista; elementos: Elemento[] }
/** En todas a la vez, por listas. Dentro, primero los que lo llevan en el nombre. */
export function buscarEnTodas(listas: readonly Lista[], porLista: ReadonlyMap<number, readonly Elemento[]>, texto: string): Hallazgo[] {
  const palabras = llano(texto).split(' ').filter(Boolean)
  if (!palabras.length) return []
  const enNombre = (e: Elemento) => (palabras.every((p) => llano(e.nombre).includes(p)) ? 0 : 1)
  return listas
    .map((lista) => ({ lista, elementos: filtrar(lista, porLista.get(lista.id) ?? [], { ...SIN_FILTRO, texto }).sort((a, b) => enNombre(a) - enNombre(b) || NOMBRES[idioma].compare(a.nombre, b.nombre)) }))
    .filter((h) => h.elementos.length)
}

/** Los elementos de cada lista, repartidos una sola vez. */
export function repartir(elementos: readonly Elemento[]): Map<number, Elemento[]> {
  const m = new Map<number, Elemento[]>()
  for (const e of elementos) {
    const suyos = m.get(e.listaId)
    if (suyos) suyos.push(e)
    else m.set(e.listaId, [e])
  }
  return m
}
/** El que ya se llama igual, sin mirar tildes ni mayúsculas. */
export function repetido(elementos: readonly Elemento[], nombre: string, menos?: number): Elemento | null {
  const n = llano(nombre)
  return (n && elementos.find((e) => e.id !== menos && llano(e.nombre) === n)) || null
}
/** El último que se apuntó. */
export const ultimo = (elementos: readonly Elemento[]): Elemento | null =>
  elementos.reduce<Elemento | null>((a, e) => (!a || e.apuntado > a.apuntado || (e.apuntado === a.apuntado && e.id > a.id) ? e : a), null)
