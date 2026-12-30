import { leerEuros } from '../dinero/euros'
import { aFecha, aNumero, type Fecha } from '../reloj/fechas'
import type { Campo, CampoFijo, CampoGuardado, Elemento, ElementoGuardado, Escala, Estado, Lista, ListaGuardada, TipoCampo } from './tipos'
import { idioma, porIdioma, tx } from '../idioma'
import { aPunto, marcas } from '../idioma/numeros'

/** Sin tildes, sin mayúsculas y sin espacios de más: para comparar y buscar. */
export const llano = (t: string): string => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ')

const DECIMAL = porIdioma((locale) => new Intl.NumberFormat(locale, { minimumFractionDigits: 0, maximumFractionDigits: 1 }))
const LARGO = porIdioma((locale) => new Intl.NumberFormat(locale, { maximumFractionDigits: 6 }))
const ALFABETO = porIdioma((locale) => new Intl.Collator(locale))
const decimal = (n: number): string => DECIMAL[idioma].format(n)

// --- Nota

/** Las medias estrellas que se pintan, de 0 a 10. Lo guardado no se redondea. */
export const mediasEstrellas = (nota: number): number => Math.round(nota / 10)
/** «4,5» estrellas u «8,7» sobre diez. */
export const mostrarNota = (nota: number, escala: Escala): string => (escala === 'diez' ? decimal(nota / 10) : decimal(mediasEstrellas(nota) / 2))
export const decirNota = (nota: number, escala: Escala): string => {
  const n = mostrarNota(nota, escala)
  return escala === 'diez' ? tx.listas.sobre10(n) : tx.listas.estrellas(n)
}
/** La media, con un decimal aunque sean estrellas. */
export const mostrarMedia = (media: number, escala: Escala): string => decimal(media / (escala === 'diez' ? 10 : 20))
/** De 0 a 10 con un decimal. `null` si no lo es. */
export function leerNota(texto: string): number | null {
  const m = /^(\d{1,2})(?:[.,](\d))?$/.exec(texto.trim())
  const nota = m ? Number(m[1]) * 10 + Number(m[2] ?? 0) : null
  return nota !== null && nota <= 100 ? nota : null
}

// --- Estado

export const estadosDe = (l: Pick<Lista, 'estadoPendiente' | 'estadoCurso' | 'estadoHecho'>): [Estado, string][] =>
  ([['pendiente', l.estadoPendiente], ['curso', l.estadoCurso.trim()], ['hecho', l.estadoHecho]] as [Estado, string][]).filter(([, nombre]) => nombre)
/** Si la lista ya no usa «a medias», lo que estaba así cuenta como pendiente. */
export const estadoVisible = (l: Pick<Lista, 'estadoCurso'>, e: Pick<Elemento, 'estado'>): Estado => (e.estado === 'curso' && !l.estadoCurso.trim() ? 'pendiente' : e.estado)
export const usa = (l: Pick<Lista, 'campos'>, campo: CampoFijo): boolean => l.campos.includes(campo)

/** Al pasar a hecho se apunta hoy si no había fecha. Al volver atrás el mismo día, se quita esa fecha y ninguna otra. */
export function cambiarEstado<T extends Pick<Elemento, 'estado' | 'hecho'>>(e: T, estado: Estado, hoy: Fecha): T {
  if (estado === 'hecho') return { ...e, estado, hecho: e.hecho ?? hoy }
  return { ...e, estado, hecho: e.hecho === hoy ? null : e.hecho }
}
/** La fecha en que se hizo, si la lista la enseña y ya está hecho. */
export const fechaHecho = (l: Lista, e: Elemento): Fecha | null => (usa(l, 'hecho') && (!usa(l, 'estado') || estadoVisible(l, e) === 'hecho') ? e.hecho : null)

// --- Precio, fechas y campos propios

/** Como el dinero de siempre, pero algo puede ser gratis. */
export const leerPrecio = (texto: string): number | null => (/^0+(?:[.,]0{1,2})?\s*€?$/.test(texto.trim()) ? 0 : leerEuros(texto))
export const esFecha = (f: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(f) && f >= '1900-01-01' && !Number.isNaN(aNumero(f)) && aFecha(aNumero(f)) === f

/** Lo que se guarda a partir de lo escrito, vacío si no hay nada, o `null` si no se entiende. */
export function leerValor(tipo: TipoCampo, texto: string): string | null {
  const t = texto.trim()
  if (!t || tipo === 'texto' || tipo === 'opciones') return t
  if (tipo === 'fecha') return esFecha(t) ? t : null
  if (tipo === 'si_no') return t === 'si' || t === 'no' ? t : null
  // «1.234,5» y «12.5» valen: el punto solo es de millar si separa grupos de tres. En inglés, igual con la coma.
  const n = aPunto(t)
  const m = /^(-?)0*(\d{1,12})(?:\.(\d{1,6}))?$/.exec(n)
  if (!m) return null
  const resto = (m[3] ?? '').replace(/0+$/, '')
  return `${m[1]}${m[2]}${resto ? `.${resto}` : ''}`
}
/** Para volver a escribirlo en su campo. */
export const paraEditarValor = (tipo: TipoCampo, valor: string): string => (tipo === 'numero' ? valor.replace('.', marcas().decimal) : valor)
export function mostrarValor(tipo: TipoCampo, valor: string, fecha: (f: Fecha) => string): string {
  if (tipo === 'si_no') return valor === 'si' ? tx.comun.si : tx.comun.no
  if (tipo === 'fecha') return esFecha(valor) ? fecha(valor) : valor
  if (tipo === 'numero') return Number.isFinite(Number(valor)) ? LARGO[idioma].format(Number(valor)) : valor
  return valor
}
export const propiosActivos = (l: Lista): Campo[] => l.propios.filter((c) => c.activo)

/** «drama, de mi madre, Drama» son dos. Sin comas dentro ni repetidas. */
export const leerEtiquetas = (texto: string): string[] => sinRepetir(texto.split(/[,\n]/).map((t) => t.trim().replace(/^#/, '')))
function sinRepetir(textos: readonly string[]): string[] {
  const vistos = new Set<string>()
  return textos.map((t) => t.trim().replace(/\s+/g, ' ')).filter((t) => t && !vistos.has(llano(t)) && vistos.add(llano(t)))
}
/** Las de una lista, de más a menos usadas. */
export function etiquetasDe(elementos: readonly Elemento[]): { etiqueta: string; veces: number }[] {
  const suma = new Map<string, { etiqueta: string; veces: number }>()
  for (const e of elementos) for (const etiqueta of e.etiquetas) {
    const ya = suma.get(llano(etiqueta))
    if (ya) ya.veces++
    else suma.set(llano(etiqueta), { etiqueta, veces: 1 })
  }
  return [...suma.values()].sort((a, b) => b.veces - a.veces || ALFABETO[idioma].compare(a.etiqueta, b.etiqueta))
}

// --- Lo que no se puede guardar, dicho antes de intentarlo

export const LARGO_NOMBRE = 200
export function problemaLista(l: ListaGuardada): string | null {
  if (!l.nombre.trim()) return tx.comun.ponleNombre
  if (l.nombre.length > 60) return tx.comun.nombreLargo
  if (usa(l, 'estado') && (!l.estadoPendiente.trim() || !l.estadoHecho.trim())) return tx.listas.problema.estados
  if ([l.estadoPendiente, l.estadoCurso, l.estadoHecho].some((n) => n.length > 30)) return tx.listas.problema.estadoLargo
  const nombres = l.propios.map((c) => llano(c.nombre))
  if (nombres.some((n) => !n)) return tx.listas.problema.campoSinNombre
  if (l.propios.some((c) => c.nombre.length > 40)) return tx.listas.problema.campoLargo
  if (new Set(nombres).size < nombres.length) return tx.listas.problema.campoRepetido
  const sin = l.propios.find((c) => c.tipo === 'opciones' && !c.opciones.length)
  if (sin) return tx.listas.problema.sinOpciones(sin.nombre.trim())
  if (l.propios.some((c) => c.opciones.join('\n').length > 4000)) return tx.listas.problema.muchasOpciones
  return null
}
export function problemaElemento(e: ElementoGuardado): string | null {
  if (!e.nombre.trim()) return tx.comun.ponleNombre
  if (e.nombre.length > LARGO_NOMBRE) return tx.listas.problema.nombreLargo(e.nombre.length, LARGO_NOMBRE)
  if (e.comentario.length > 4000) return tx.listas.problema.comentarioLargo(e.comentario.length)
  if (e.ubicacion.length > 200) return tx.listas.problema.ubicacionLarga
  if (e.etiquetas.join('\n').length > 2000) return tx.listas.problema.muchasEtiquetas
  if (e.hecho !== null && !esFecha(e.hecho)) return tx.listas.problema.fecha
  if (Object.values(e.valores).some((v) => v.length > 1000)) return tx.listas.problema.valorLargo
  return null
}

// --- Elementos nuevos y de paso

export const elementoNuevo = (l: Lista, nombre: string, orden: number, hoy: Fecha): ElementoGuardado => ({
  id: null, listaId: l.id, nombre: nombre.trim().replace(/\s+/g, ' '), orden, apuntado: hoy, comentario: '', nota: null,
  estado: usa(l, 'estado') ? estadoVisible(l, { estado: l.alAnadir }) : 'pendiente', hecho: null, ubicacion: '', precio: null, enlace: '', etiquetas: [], favorito: false, valores: {},
})

/** Con los campos propios que se llaman igual en las dos listas. Lo demás no se ve en la nueva, pero sigue guardado y vuelve si vuelve. */
export function mover(e: Elemento, desde: Pick<Lista, 'propios'>, hasta: Pick<Lista, 'id' | 'propios'>, orden: number): Elemento {
  const valores: Record<number, string> = { ...e.valores }
  for (const c of desde.propios) {
    const pareja = hasta.propios.find((x) => x.tipo === c.tipo && llano(x.nombre) === llano(c.nombre))
    const valor = valores[c.id]
    if (!pareja || valor === undefined || valores[pareja.id] !== undefined) continue
    valores[pareja.id] = valor
    delete valores[c.id]
  }
  return { ...e, listaId: hasta.id, orden, valores }
}

/** Si solo cambia el puesto, en pantalla no cambia nada. */
export const igualSalvoOrden = (a: Elemento, b: Elemento): boolean =>
  a === b || (Object.keys(b) as (keyof Elemento)[]).every((k) => k === 'orden' || a[k] === b[k])

/** El sitio del siguiente: al final. */
export const ultimoOrden = (cosas: readonly { orden: number }[]): number => cosas.reduce((a, x) => Math.max(a, x.orden), 0) + 1
/** «Libros (copia)», «Libros (copia 2)»… sin repetir ninguno ni pasarse de largo. */
export function nombreDeCopia(nombre: string, nombres: readonly string[]): string {
  const usados = new Set(nombres.map(llano))
  for (let i = 1; ; i++) {
    const cola = tx.listas.copia(i)
    const letras = [...nombre.trim()]
    while (letras.join('').length + cola.length > 60) letras.pop()
    const n = letras.join('').trim() + cola
    if (!usados.has(llano(n))) return n
  }
}
/** Una por línea. */
export const leerOpciones = (texto: string): string[] => sinRepetir(texto.split('\n'))
/** Como se guardan: sin espacios de más, y con opciones solo los que son de opciones. */
export const limpios = (campos: readonly CampoGuardado[]): CampoGuardado[] => campos.map((c) => ({ ...c, nombre: c.nombre.trim(), opciones: c.tipo === 'opciones' ? sinRepetir(c.opciones) : [] }))
