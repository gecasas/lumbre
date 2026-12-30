/**
 * De un archivo iCal a los eventos de unos días. Funciones puras: la zona horaria y los días entran como parámetros. En la
 * app corren en otro hilo (`trabajador.ts`): un calendario de miles de eventos no puede frenar la interfaz.
 *
 * `ical.js` lee el formato y calcula las repeticiones. Las zonas, las excepciones y los límites se llevan aquí, porque se
 * lee evento a evento: uno mal escrito se salta y no se lleva a los demás por delante.
 */
import ICAL from 'ical.js'
import { aFecha, aNumero, type Fecha } from '../reloj/fechas'
import { aTexto, enUnaLinea } from './texto'
import type { Ficha, Ocurrencia } from './tipos'
import { aInstante, desfaseDe, type Desfase } from './zonas'

const DIA = 86_400_000
/** Una regla que se repite cada segundo desde hace años no puede dejar esto pensando. */
const MAX_VUELTAS = 60_000
/** En una ventana de un año y pico, ni varios al día llegan aquí. */
const MAX_POR_EVENTO = 5_000

/** Una fecha o una hora, tal como venía. */
interface Momento {
  /** La hora de pared, como si fuera UTC. */
  pared: number
  /** Sin nombre, la hora vale igual en todas partes. */
  zona: string | null
  /** Un día entero, sin hora. */
  dia: boolean
}

interface Crudo {
  ficha: Ficha
  inicio: Momento
  /** O acaba en un momento, o dura un rato. */
  fin: Momento | null
  dura: number | null
  reglas: { regla: ICAL.Recur; hasta: Momento | null }[]
  /** Días sueltos que se añaden y que se quitan. */
  ademas: Momento[]
  menos: Momento[]
  /** Solo en una excepción: a qué día de la serie sustituye. */
  sustituye: Momento | null
  cancelado: boolean
}

export interface Leido {
  crudos: Crudo[]
  zonas: Map<string, Desfase>
  /** Eventos que no se han podido leer. */
  saltados: number
}

/** Los trozos que interesan, línea a línea. Lo de dentro de un evento, como sus avisos, se queda fuera. */
function* trozos(texto: string): Generator<['VEVENT' | 'VTIMEZONE', string]> {
  let cual: 'VEVENT' | 'VTIMEZONE' | null = null
  let lineas: string[] = []
  let anidado = 0
  for (const linea of texto.split(/\r\n|\n|\r/)) {
    const abre = /^BEGIN:(\w[\w-]*)\s*$/i.exec(linea)?.[1]?.toUpperCase()
    const cierra = /^END:(\w[\w-]*)\s*$/i.exec(linea)?.[1]?.toUpperCase()
    if (!cual) {
      if (abre === 'VEVENT' || abre === 'VTIMEZONE') {
        cual = abre
        lineas = [`BEGIN:${abre}`]
        anidado = 0
      }
      continue
    }
    if (cierra === cual && !anidado) {
      yield [cual, [...lineas, `END:${cual}`].join('\r\n')]
      cual = null
      continue
    }
    const deEvento = cual === 'VEVENT'
    if (abre && deEvento) anidado++
    if (linea && !(deEvento && anidado)) lineas.push(linea)
    if (cierra && deEvento) anidado--
  }
}

const utc = (t: ICAL.Time): number => {
  // `Date.UTC` toma los años de dos cifras por 19xx.
  const d = new Date(0)
  d.setUTCFullYear(t.year, t.month - 1, t.day)
  return d.getTime() + (t.isDate ? 0 : ((t.hour * 60 + t.minute) * 60 + Math.min(59, t.second)) * 1000)
}

function momento(t: ICAL.Time, tzid?: string): Momento {
  const zona = t.isDate ? null : t.zone === ICAL.Timezone.utcTimezone ? 'UTC' : (tzid ?? null)
  const pared = utc(t)
  if (!Number.isFinite(pared)) throw new Error('fecha imposible')
  return { pared, zona, dia: t.isDate }
}

function momentos(c: ICAL.Component, nombre: string): Momento[] {
  return c.getAllProperties(nombre).flatMap((p) =>
    (p.getValues() as unknown[]).flatMap((v) => {
      const t = v instanceof ICAL.Period ? v.start : v
      return t instanceof ICAL.Time ? [momento(t, p.getFirstParameter('tzid'))] : []
    }))
}

function leerEvento(texto: string): Crudo {
  const c = new ICAL.Component(ICAL.parse(texto) as unknown[])
  const escrito = (nombre: string) => { const v: unknown = c.getFirstPropertyValue(nombre); return typeof v === 'string' ? v : '' }
  const inicio = momentos(c, 'dtstart')[0]
  if (!inicio) throw new Error('sin principio')
  const dura: unknown = c.getFirstPropertyValue('duration')
  const reglas = c.getAllProperties('rrule').flatMap((p) => {
    const regla: unknown = p.getFirstValue()
    if (!(regla instanceof ICAL.Recur)) return []
    // El límite va en UTC y la serie, en su hora: compararlos es cosa de aquí, que sabe de zonas.
    const until = regla.until
    regla.until = null
    // Sin decir el día, vale el del principio. `ical.js` pasa el 29 de febrero o el 31 al mes siguiente, y esos años o
    // meses hay que saltarlos: diciéndoselo, lo hace bien.
    const d = new Date(inicio.pared)
    if (d.getUTCDate() > 28 && Object.keys(regla.parts).length === 0 && (regla.freq === 'YEARLY' || regla.freq === 'MONTHLY')) {
      if (regla.freq === 'YEARLY') regla.setComponent('BYMONTH', [d.getUTCMonth() + 1])
      regla.setComponent('BYMONTHDAY', [d.getUTCDate()])
    }
    return [{ regla, hasta: until && momento(until) }]
  })
  const ademas = momentos(c, 'rdate')
  const sustituye = momentos(c, 'recurrence-id')[0] ?? null
  return {
    ficha: {
      uid: escrito('uid').slice(0, 1000) || `sin-uid-${inicio.pared}`,
      titulo: enUnaLinea(escrito('summary'), 500),
      lugar: enUnaLinea(escrito('location'), 500),
      descripcion: aTexto(escrito('description')),
      repite: reglas.length > 0 || ademas.length > 0 || sustituye !== null,
    },
    inicio,
    fin: momentos(c, 'dtend')[0] ?? null,
    dura: dura instanceof ICAL.Duration ? dura.toSeconds() * 1000 : null,
    reglas, ademas, sustituye,
    menos: momentos(c, 'exdate'),
    cancelado: escrito('status').toUpperCase() === 'CANCELLED',
  }
}

/** Una zona que el sistema no conoce por su nombre, como las de Outlook: vale la que describe el propio archivo. */
function zonaDelArchivo(texto: string): [string, Desfase] | null {
  const c = new ICAL.Component(ICAL.parse(texto) as unknown[])
  const tzid: unknown = c.getFirstPropertyValue('tzid')
  if (typeof tzid !== 'string') return null
  const zona = new ICAL.Timezone({ component: c, tzid })
  const enPared = (ms: number): number => {
    const d = new Date(ms)
    return zona.utcOffset(new ICAL.Time({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: d.getUTCHours(), minute: d.getUTCMinutes(), second: 0, isDate: false }, ICAL.Timezone.localTimezone)) * 1000
  }
  return [tzid, (instante) => enPared(instante + enPared(instante))]
}

/** Falla solo si no es un calendario. */
export function leer(texto: string): Leido {
  if (!/^\ufeff?BEGIN:VCALENDAR/i.test(texto)) throw new Error('No es un calendario.')
  const leido: Leido = { crudos: [], zonas: new Map(), saltados: 0 }
  for (const [cual, trozo] of trozos(texto)) {
    try {
      if (cual === 'VEVENT') leido.crudos.push(leerEvento(trozo))
      else {
        const zona = zonaDelArchivo(trozo)
        if (zona && !desfaseDe(zona[0])) leido.zonas.set(...zona)
      }
    } catch {
      if (cual === 'VEVENT') leido.saltados++
    }
  }
  return leido
}

const aHora = (pared: number): string => new Date(pared).toISOString().slice(11, 16)
const aDia = (pared: number): Fecha => aFecha(Math.floor(pared / DIA))

/** Los días que se piden, incluidos los dos. */
export type Rango = readonly [desde: Fecha, hasta: Fecha]

/** Lo que pasa en alguno de esos rangos, cada cosa una vez. */
export function expandirVarios(leido: Leido, rangos: readonly Rango[], zona: string): Ocurrencia[] {
  if (rangos.length < 2) return rangos.flatMap(([desde, hasta]) => expandir(leido, desde, hasta, zona))
  const unicas = new Map<string, Ocurrencia>()
  for (const [desde, hasta] of rangos) for (const o of expandir(leido, desde, hasta, zona)) unicas.set(`${o.ficha.uid}\n${o.clave}\n${o.desde}`, o)
  return [...unicas.values()]
}

/** Lo que pasa entre esos dos días, incluidos, en la hora de `zona`. Sin orden. */
export function expandir({ crudos, zonas }: Leido, desde: Fecha, hasta: Fecha, zona: string): Ocurrencia[] {
  const local = desfaseDe(zona) ?? (() => 0)
  const instante = (m: Momento): number => (m.dia ? m.pared : aInstante(m.pared, m.zona === null ? local : (desfaseDe(m.zona) ?? zonas.get(m.zona) ?? local)))
  const [primero, ultimo] = [aNumero(desde) * DIA, (aNumero(hasta) + 1) * DIA]
  const salida: Ocurrencia[] = []

  /** Un día de la serie se llama siempre igual, esté donde esté el ordenador. */
  const claveDe = (m: Momento): string => (m.dia ? aDia(m.pared) : new Date(instante(m)).toISOString().slice(0, 19))
  /** A veces un día quitado o cambiado viene solo con la fecha, aunque la serie tenga hora. */
  const nombres = (m: Momento): string[] => (m.dia ? [claveDe(m)] : [claveDe(m), aDia(m.pared)])

  const poner = (crudo: Crudo, inicio: Momento, original: Momento) => {
    if (inicio.dia) {
      const dias = Math.max(1, Math.round((crudo.fin ? crudo.fin.pared - crudo.inicio.pared : (crudo.dura ?? DIA)) / DIA))
      const final = inicio.pared + dias * DIA
      if (final <= primero || inicio.pared >= ultimo) return
      salida.push({ ficha: crudo.ficha, clave: claveDe(original), desde: aDia(inicio.pared), hora: null, hasta: aDia(final - DIA), horaFin: null, minutos: null })
      return
    }
    // Lo que dura es siempre lo mismo, también la noche en que cambia la hora.
    const dura = Math.max(0, crudo.fin ? instante(crudo.fin) - instante(crudo.inicio) : (crudo.dura ?? 0))
    const i = instante(inicio)
    const [a, b] = [i + local(i), i + dura + local(i + dura)]
    if (b < primero || (b === primero && dura > 0) || a >= ultimo) return
    // Lo que acaba a las doce de la noche no llega a tocar el día siguiente.
    salida.push({ ficha: crudo.ficha, clave: claveDe(original), desde: aDia(a), hora: aHora(a), hasta: aDia(dura > 0 ? b - 1 : b), horaFin: aHora(b), minutos: Math.max(0, Math.round((b - a) / 60_000)) })
  }

  // Lo cambiado va aparte: puede haberse movido a estos días desde muy lejos, o al revés.
  const cambiados = new Map<string, Set<string>>()
  for (const c of crudos) {
    if (!c.sustituye) continue
    const suyos = cambiados.get(c.ficha.uid) ?? new Set<string>()
    cambiados.set(c.ficha.uid, suyos.add(claveDe(c.sustituye)))
  }

  for (const c of crudos) {
    if (c.sustituye) {
      if (!c.cancelado) poner(c, c.inicio, c.sustituye)
      continue
    }
    if (c.cancelado) continue
    if (!c.ficha.repite) {
      // Casi todos son así, y casi ninguno es de estos días.
      if (c.inicio.pared < ultimo + 2 * DIA) poner(c, c.inicio, c.inicio)
      continue
    }
    const fuera = new Set([...(cambiados.get(c.ficha.uid) ?? []), ...c.menos.map(claveDe)])
    const vistos = new Set<string>()
    const una = (pared: number) => {
      const m = { ...c.inicio, pared }
      const clave = claveDe(m)
      if (vistos.has(clave) || nombres(m).some((n) => fuera.has(n))) return
      vistos.add(clave)
      const habia = salida.length
      poner(c, m, m)
      // Solo se recuerda lo que ha salido: en una serie de hace veinte años, lo demás sobra.
      if (salida.length === habia) vistos.delete(clave)
    }
    // El primero cuenta siempre, lo diga la regla o no.
    una(c.inicio.pared)
    for (const m of c.ademas) una(m.dia === c.inicio.dia ? enSuZona(m, c.inicio, instante, zonas) : m.pared)
    for (const { regla, hasta: limite } of c.reglas) {
      const d = new Date(c.inicio.pared)
      const empieza = new ICAL.Time({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: d.getUTCHours(), minute: d.getUTCMinutes(), second: d.getUTCSeconds(), isDate: c.inicio.dia }, ICAL.Timezone.localTimezone)
      const acaba = limite && (limite.dia ? limite.pared + DIA - 1 : instante(limite))
      try {
        const vueltas = regla.iterator(empieza)
        for (let n = 0, puestos = 0, t = vueltas.next() as ICAL.Time | null; t && n < MAX_VUELTAS && puestos < MAX_POR_EVENTO; n++, t = vueltas.next() as ICAL.Time | null) {
          const pared = utc(t)
          if (pared >= ultimo + 2 * DIA) break
          if (acaba !== null && (limite!.dia || c.inicio.dia ? pared : instante({ ...c.inicio, pared })) > acaba) break
          const habia = salida.length
          // Muy atrás no hace falta mirar nada: ni zonas ni excepciones.
          if (pared >= primero - 40 * DIA || dura(c) >= 38 * DIA) una(pared)
          if (salida.length > habia) puestos++
        }
      } catch {
        // Una regla imposible: queda al menos el primer día.
      }
    }
  }
  return salida
}

const dura = (c: Crudo): number => (c.fin ? c.fin.pared - c.inicio.pared : (c.dura ?? 0))

/** Un día añadido puede venir en otra zona que la serie: se pasa a la suya. */
function enSuZona(m: Momento, serie: Momento, instante: (m: Momento) => number, zonas: Map<string, Desfase>): number {
  if (m.dia || m.zona === serie.zona || serie.zona === null) return m.pared
  const i = instante(m)
  return i + (desfaseDe(serie.zona) ?? zonas.get(serie.zona) ?? (() => 0))(i)
}
