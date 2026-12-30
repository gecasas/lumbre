import { aFecha, aNumero, diaSemana, sumarDias, type Fecha } from '../reloj/fechas'
import type { Pendiente } from './tipos'
import { idioma, tx, type Idioma } from '../idioma'

interface Palabras { dias: readonly string[]; meses: readonly string[] }
const ES: Palabras = {
  dias: ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'],
  meses: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
}
const EN: Palabras = {
  dias: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
  meses: ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'],
}
const cortas = (nombres: readonly string[]): string[] => nombres.map((n) => n.slice(0, 3))

// Grupos: la hora si lleva minutos, los minutos y la hora suelta.
const HORA_ES = String.raw`(?:a las? )?([01]?\d|2[0-3])(?:[:.]([0-5]\d) ?h?|(?: ?h))(?![\d:/])|a las? ([01]?\d|2[0-3])(?![\d:/])`
// Grupos: hora, minutos y a/p; hora y a/p; hora suelta. Sin «am» ni «pm» son 24 horas, como en toda la app.
const HORA_EN = String.raw`(?:at )?([01]?\d|2[0-3])[:.]([0-5]\d)(?: ?([ap])\.?m\.?(?!\w)| ?h)?(?![\d:/])|(?:at )?(1[0-2]|0?[1-9]) ?([ap])\.?m\.?(?!\w)|at ([01]?\d|2[0-3])(?![\d:/])`
const dosCifras = (n: number | string): string => String(n).padStart(2, '0')
const LEER_HORA: Readonly<Record<Idioma, { patron: string; leer: (h: RegExpExecArray) => string }>> = {
  es: { patron: HORA_ES, leer: (h) => `${dosCifras(h[1] ?? h[3]!)}:${h[2] ?? '00'}` },
  en: {
    patron: HORA_EN,
    leer: (h) => {
      const [hora, parte] = [Number(h[1] ?? h[4] ?? h[6]), h[3] ?? h[5]]
      return `${dosCifras(parte === 'p' && hora < 12 ? hora + 12 : parte === 'a' && hora === 12 ? 0 : hora)}:${h[2] ?? '00'}`
    },
  },
}
const DIA_MES = String.raw`(\d{1,2})(?: de)? (${[...ES.meses, ...cortas(ES.meses)].join('|')})\b\.?(?: (?:de |del )?(\d{4}))?`
const MES_EN = `(${EN.meses.join('|')}|sept|${cortas(EN.meses).join('|')})`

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
/** Se escriben igual en los dos: «2027-01-15», «15/1», «15/01/2027». Primero el día, también en inglés. */
const ISO: Regla = [new RegExp(`${DE_ANTES}(\\d{4})-(\\d{2})-(\\d{2})(?![\\w/-])`), (m) => valida(+m[1]!, +m[2]!, +m[3]!)]
const conBarras = (articulo: string): Regla =>
  [new RegExp(`${DE_ANTES}(?!24/7(?!/))(?:${articulo} )?(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?(?![\\w/-])`), (m, hoy) => (m[3] ? valida(+m[3] + (m[3].length === 2 ? 2000 : 0), +m[2]!, +m[1]!) : proxima(+m[2]!, +m[1]!, hoy))]
const mesDe = (nombre: string, { meses }: Palabras): number => 1 + meses.findIndex((n) => n.startsWith(nombre.slice(0, 3)))
const enMes = (ano: string | undefined, mes: number, dia: number, hoy: Fecha): Fecha | null => (ano ? valida(+ano, mes, dia) : proxima(mes, dia, hoy))
/** El próximo día 5, sea de este mes o del que lo tenga. */
function proximoNumero(dia: number, hoy: Fecha): Fecha | null {
  for (let i = 0; i <= 62; i++) if (Number(sumarDias(hoy, i).slice(8)) === dia) return sumarDias(hoy, i)
  return null
}

const REGLAS: Readonly<Record<Idioma, readonly Regla[]>> = {
  es: [
    ISO,
    conBarras('el'),
    [new RegExp(`${DE_ANTES}(?:el )?(?:dia )?${DIA_MES}(?!\\w)`), (m, hoy) => enMes(m[3], mesDe(m[2]!, ES), +m[1]!, hoy)],
    [/(?<!\w)pasado manana(?!\w)/, (_, hoy) => sumarDias(hoy, 2)],
    // «Por la mañana» y «mañana por la mañana»: solo la primera es un día.
    [/(?<!\w)(?<!la )manana(?!\w)/, (_, hoy) => sumarDias(hoy, 1)],
    [/(?<!\w)hoy(?!\w)/, (_, hoy) => hoy],
    [new RegExp(`(?<!\\w)(?:(?:el|este) )?(?:proximo )?(${[...ES.dias, ...cortas(ES.dias).filter((c) => c !== 'mar')].join('|')})(?!\\w)`), (m, hoy) => proximoDia(m[1]!, ES, hoy)],
    // «Mar» es también el mar: solo es martes si detrás va una hora.
    [new RegExp(`(?<!\\w)(?:el )?(mar)(?= (?:${HORA_ES}))`), (m, hoy) => proximoDia(m[1]!, ES, hoy)],
    [/(?<!\w)(?:el )?dia (\d{1,2})(?![\w/])/, (m, hoy) => proximoNumero(+m[1]!, hoy)],
  ],
  en: [
    ISO,
    conBarras('(?:on|by)'),
    [new RegExp(`${DE_ANTES}(?:(?:on|by) )?(?:the )?(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${MES_EN}\\b\\.?(?:,? (\\d{4}))?(?!\\w)`), (m, hoy) => enMes(m[3], mesDe(m[2]!, EN), +m[1]!, hoy)],
    [new RegExp(`(?<![\\w-])(?:(?:on|by) )?${MES_EN}\\.? (\\d{1,2})(?:st|nd|rd|th)?(?![\\w/:]|\\.\\d)(?:,? (\\d{4}))?(?!\\w)`), (m, hoy) => enMes(m[3], mesDe(m[1]!, EN), +m[2]!, hoy)],
    [/(?<!\w)(?:by )?(?:the )?day after tomorrow(?!\w)/, (_, hoy) => sumarDias(hoy, 2)],
    [/(?<!\w)(?:by )?tomorrow(?!\w)/, (_, hoy) => sumarDias(hoy, 1)],
    [/(?<!\w)today(?!\w)/, (_, hoy) => hoy],
    [new RegExp(`(?<!\\w)(?:(?:on|by) )?(?:(?:this|next) )?(${EN.dias.join('|')}|mon|tues?|wed|thu(?:rs?)?|fri)(?!\\w)`), (m, hoy) => proximoDia(m[1]!, EN, hoy)],
    // «Sun» es también el sol, y «sat», estar sentado: solo son días si se dice «on» o detrás va una hora.
    [new RegExp(`(?<!\\w)(?:(?:on|by|this|next) )?(sat|sun)(?= (?:${HORA_EN}))|(?<!\\w)(?:on|by|next) (sat|sun)(?!\\w)`), (m, hoy) => proximoDia((m[1] ?? m.at(-1))!, EN, hoy)],
    // «The 5th», si con eso acaba o detrás va una hora: «the 5th floor» no es un día.
    [new RegExp(`(?<!\\w)(?:(?:on|by) )?the (\\d{1,2})(?:st|nd|rd|th)(?=$| (?:${HORA_EN}))`), (m, hoy) => proximoNumero(+m[1]!, hoy)],
  ],
}
/** Siempre por delante: un jueves, «jueves» es el que viene. */
function proximoDia(nombre: string, { dias }: Palabras, hoy: Fecha): Fecha {
  const n = cortas(dias).indexOf(nombre.slice(0, 3))
  return sumarDias(hoy, ((n - diaSemana(aNumero(hoy)) + 6) % 7) + 1)
}

export type PendienteNuevo = Omit<Pendiente, 'id'>

/** «Dentista jue 16:30» es «Dentista», el jueves que viene a las 16:30. Lo que no se entiende se queda en el texto. Se escribe en el idioma de la app. */
export function leerLinea(linea: string, hoy: Fecha): PendienteNuevo {
  const original = linea.trim().replace(/\s+/g, ' ')
  const nada = { texto: original, fecha: null, hora: null, hecho: null }
  const plano = llano(original)
  for (const [patron, leer] of REGLAS[idioma]) {
    const m = patron.exec(plano)
    const fecha = m && leer(m, hoy)
    if (!m || !fecha) continue
    const quitar: [number, number][] = [[m.index, m.index + m[0].length]]
    // La hora solo cuenta si hay día, y no puede salir de la propia fecha.
    const sinFecha = plano.slice(0, m.index) + ' '.repeat(m[0].length) + plano.slice(m.index + m[0].length)
    const h = new RegExp(`(?<![\\w:/.,])(?:${LEER_HORA[idioma].patron})(?!\\w)`).exec(sinFecha)
    if (h) quitar.push([h.index, h.index + h[0].length])
    const texto = [...original]
      .map((c, i) => (quitar.some(([a, b]) => i >= a && i < b) ? ' ' : c)).join('')
      .replace(/\s+/g, ' ').replace(/^[\s,.:;–-]+|[\s,:;–-]+$/g, '').replace(/ ,/g, ',')
    return { ...nada, texto: texto || original, fecha, hora: h && LEER_HORA[idioma].leer(h) }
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
  return larga ? tx.pendientes.larga(larga.texto.slice(0, 30).trim(), larga.texto.length, LARGO) : null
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
