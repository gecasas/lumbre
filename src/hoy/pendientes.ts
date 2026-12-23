import { aFecha, aNumero, diaSemana, sumarDias, type Fecha } from '../reloj/fechas'
import type { Pendiente } from './tipos'

const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo']
const CORTOS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

const HORA = String.raw`(?:a las? )?([01]?\d|2[0-3])(?:[:.]([0-5]\d) ?h?|(?: ?h))(?![\d:/])|a las? ([01]?\d|2[0-3])(?![\d:/])`
const DIA_MES = String.raw`(\d{1,2})(?: de)? (${MESES.join('|')}|${MESES.map((m) => m.slice(0, 3)).join('|')})\b\.?(?: (?:de |del )?(\d{4}))?`

/** Sin tildes y en minúsculas, letra por letra: las posiciones siguen siendo las del original. */
const llano = (t: string): string => [...t].map((c) => c.normalize('NFD')[0]!.toLowerCase()).join('')

/** Existe en el calendario, y no antes de 1900. */
function valida(a: number, m: number, d: number): Fecha | null {
  const f = `${String(a).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  return a >= 1900 && m >= 1 && m <= 12 && d >= 1 && d <= 31 && aFecha(aNumero(f)) === f ? f : null
}
/** Sin año, la próxima vez que sea ese día. */
function proxima(m: number, d: number, hoy: Fecha): Fecha | null {
  const a = Number(hoy.slice(0, 4))
  // El 29 de febrero puede tardar hasta ocho años.
  for (let i = 0; i <= 8; i++) {
    const f = valida(a + i, m, d)
    if (f && f >= hoy) return f
  }
  return null
}

type Regla = [RegExp, (m: RegExpExecArray, hoy: Fecha) => Fecha | null]
const DE_ANTES = '(?<![\\w/-])'
const REGLAS: Regla[] = [
  [new RegExp(`${DE_ANTES}(\\d{4})-(\\d{2})-(\\d{2})(?![\\w/-])`), (m) => valida(+m[1]!, +m[2]!, +m[3]!)],
  [new RegExp(`${DE_ANTES}(?!24/7(?!/))(?:el )?(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?(?![\\w/-])`), (m, hoy) => (m[3] ? valida(+m[3] + (m[3].length === 2 ? 2000 : 0), +m[2]!, +m[1]!) : proxima(+m[2]!, +m[1]!, hoy))],
  [new RegExp(`${DE_ANTES}(?:el )?(?:dia )?${DIA_MES}(?!\\w)`), (m, hoy) => {
    const mes = 1 + MESES.findIndex((n) => n.startsWith(m[2]!))
    return m[3] ? valida(+m[3], mes, +m[1]!) : proxima(mes, +m[1]!, hoy)
  }],
  [/(?<!\w)pasado manana(?!\w)/, (_, hoy) => sumarDias(hoy, 2)],
  // «Por la mañana» y «mañana por la mañana»: solo la primera es un día.
  [/(?<!\w)(?<!la )manana(?!\w)/, (_, hoy) => sumarDias(hoy, 1)],
  [/(?<!\w)hoy(?!\w)/, (_, hoy) => hoy],
  [new RegExp(`(?<!\\w)(?:(?:el|este) )?(?:proximo )?(${DIAS.join('|')}|${CORTOS.filter((c) => c !== 'mar').join('|')})(?!\\w)`), (m, hoy) => proximoDia(m[1]!, hoy)],
  // «Mar» es también el mar: solo es martes si detrás va una hora.
  [new RegExp(`(?<!\\w)(?:el )?(mar)(?= (?:${HORA}))`), (m, hoy) => proximoDia(m[1]!, hoy)],
  [/(?<!\w)(?:el )?dia (\d{1,2})(?![\w/])/, (m, hoy) => {
    for (let i = 0; i <= 62; i++) if (Number(sumarDias(hoy, i).slice(8)) === +m[1]!) return sumarDias(hoy, i)
    return null
  }],
]
/** Siempre por delante: un jueves, «jueves» es el que viene. */
function proximoDia(nombre: string, hoy: Fecha): Fecha {
  const n = CORTOS.indexOf(nombre.slice(0, 3))
  return sumarDias(hoy, ((n - diaSemana(aNumero(hoy)) + 6) % 7) + 1)
}

export type PendienteNuevo = Omit<Pendiente, 'id'>

/** «Dentista jue 16:30» es «Dentista», el jueves que viene a las 16:30. Lo que no se entiende se queda en el texto. */
export function leerLinea(linea: string, hoy: Fecha): PendienteNuevo {
  const original = linea.trim().replace(/\s+/g, ' ')
  const nada = { texto: original, fecha: null, hora: null, hecho: null }
  const plano = llano(original)
  for (const [patron, leer] of REGLAS) {
    const m = patron.exec(plano)
    const fecha = m && leer(m, hoy)
    if (!m || !fecha) continue
    const quitar: [number, number][] = [[m.index, m.index + m[0].length]]
    // La hora solo cuenta si hay día, y no puede salir de la propia fecha.
    const sinFecha = plano.slice(0, m.index) + ' '.repeat(m[0].length) + plano.slice(m.index + m[0].length)
    const h = new RegExp(`(?<![\\w:/.,])(?:${HORA})(?!\\w)`).exec(sinFecha)
    if (h) quitar.push([h.index, h.index + h[0].length])
    const texto = [...original]
      .map((c, i) => (quitar.some(([a, b]) => i >= a && i < b) ? ' ' : c)).join('')
      .replace(/\s+/g, ' ').replace(/^[\s,.:;–-]+|[\s,:;–-]+$/g, '').replace(/ ,/g, ',')
    return { ...nada, texto: texto || original, fecha, hora: h ? `${(h[1] ?? h[3]!).padStart(2, '0')}:${h[2] ?? '00'}` : null }
  }
  return nada
}

/** Una cosa por línea. Las viñetas de una lista pegada no forman parte del texto. */
export const leerLista = (texto: string, hoy: Fecha): PendienteNuevo[] =>
  texto.split('\n').map((l) => l.replace(/^\s*(?:[-*•–]|\[[ x]?\])\s+/i, '').trim()).filter(Boolean).map((l) => leerLinea(l, hoy))

export const LARGO = 300
/** Se dice antes de guardar: recortarla perdería el final sin que se note. */
export function problemaLista(lista: readonly PendienteNuevo[]): string | null {
  const larga = lista.find((p) => p.texto.length > LARGO)
  return larga ? `«${larga.texto.slice(0, 30).trim()}…» tiene ${larga.texto.length} letras y caben ${LARGO}. Pártela en dos líneas.` : null
}

/** Primero lo que lleva fecha, por orden; después, lo demás como se apuntó. Lo hecho hoy se queda tachado hasta mañana. */
export function ordenar(lista: readonly Pendiente[], hoy: Fecha): Pendiente[] {
  const clave = (p: Pendiente) => (p.fecha ? `${p.fecha} ${p.hora ?? ''}` : '9')
  return lista
    .filter((p) => p.hecho === null || p.hecho === hoy)
    .sort((a, b) => (clave(a) < clave(b) ? -1 : clave(a) > clave(b) ? 1 : a.id - b.id))
}

/** Lo contrario de `leerLinea`: al guardarlo sin tocar nada, sale lo mismo. */
export const paraEditarLinea = (p: Pick<Pendiente, 'texto' | 'fecha' | 'hora'>): string =>
  [p.texto, p.fecha?.split('-').reverse().join('/'), p.hora].filter(Boolean).join(' ')
