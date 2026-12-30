import { leerLinea } from '../hoy/pendientes'
import type { Pendiente } from '../hoy/tipos'
import { pausasDe } from '../habitos/pausas'
import type { Pausa } from '../habitos/tipos'
import { aFecha, aNumero, diaSemana, sumarDias, type Fecha } from '../reloj/fechas'
import type { ClaseEvento, Evento, EventoNuevo } from './tipos'
import { idioma, tx, type Idioma } from '../idioma'

const MINUTOS_DIA = 1440
/** Mover y estirar van a saltos de un cuarto de hora. */
export const SALTO = 15
export const DURACION = 60

export const aMinutos = (hora: string): number => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3))
export const aHora = (minutos: number): string => `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`
const aSalto = (minutos: number): number => Math.round(minutos / SALTO) * SALTO

/** Las semanas enteras que cubren un mes, de lunes a domingo: entre 28 y 42 días. */
export function semanasDelMes(mes: Fecha): Fecha[] {
  const primero = aNumero(`${mes.slice(0, 7)}-01`)
  const [ano, m] = [Number(mes.slice(0, 4)), Number(mes.slice(5, 7))]
  const ultimo = aNumero(m === 12 ? `${ano + 1}-01-01` : `${ano}-${String(m + 1).padStart(2, '0')}-01`) - 1
  const lunes = primero - diaSemana(primero)
  const domingo = ultimo + 6 - diaSemana(ultimo)
  return Array.from({ length: domingo - lunes + 1 }, (_, i) => aFecha(lunes + i))
}

/** Los de todo el día, primero. A la misma hora, los de Lumbre antes que los de Google, que llevan número negativo. */
export function comparar(a: Evento, b: Evento): number {
  const clave = (e: Evento) => `${e.fecha} ${e.hora ?? ''}`
  return clave(a) < clave(b) ? -1 : clave(a) > clave(b) ? 1 : Number(a.id < 0) - Number(b.id < 0) || Math.abs(a.id) - Math.abs(b.id)
}

/** Cuándo acaba. A las 23:30 y dos horas, acaba el día siguiente a la 1:30. */
export function fin(e: Pick<Evento, 'fecha' | 'hora' | 'minutos'>): { fecha: Fecha; hora: string | null } {
  if (e.hora === null || e.minutos === null) return { fecha: e.fecha, hora: null }
  const total = aMinutos(e.hora) + e.minutos
  return { fecha: sumarDias(e.fecha, Math.floor(total / MINUTOS_DIA)), hora: aHora(total % MINUTOS_DIA) }
}

/** Todavía no ha acabado. `ahora` es `HH:MM`. */
function queda(e: Evento, hoy: Fecha, ahora: string): boolean {
  const f = fin(e)
  return f.fecha > hoy || (f.fecha === hoy && (f.hora === null || f.hora > ahora))
}

/** Lo que queda por delante: lo de hoy sigue saliendo hasta que acaba. */
export const proximos = <T extends Evento>(eventos: readonly T[], hoy: Fecha, ahora: string, cuantos: number): T[] =>
  eventos.filter((e) => queda(e, hoy, ahora)).sort(comparar).slice(0, cuantos)

/** «Se te pasó»: lo que vino de Cuando pueda, era para otro día y sigue sin hacer. Lo último, primero. */
export const pasadas = (eventos: readonly Evento[], hoy: Fecha, ahora: string): Evento[] =>
  eventos.filter((e) => e.tarea === 'pendiente' && e.fecha < hoy && !queda(e, hoy, ahora)).sort((a, b) => comparar(b, a))

/** Darle otro día a lo que se pasó. Si es hoy y su hora ya no llega, queda para todo el día: si no, no se vería. */
export const recolocar = (e: Evento, fecha: Fecha, hoy: Fecha, ahora: string): Evento =>
  fecha === hoy && e.hora !== null && e.hora <= ahora ? { ...e, fecha, hora: null, minutos: null } : { ...e, fecha }

/** Días que faltan. Negativo si ya empezó otro día. */
export const faltan = (e: Pick<Evento, 'fecha'>, hoy: Fecha): number => aNumero(e.fecha) - aNumero(hoy)

/** Llevarlo a otro día, y a otra hora si se suelta en la semana. Con `null` pasa a ser de todo el día. */
export function mover<T extends EventoNuevo>(e: T, fecha: Fecha, minuto?: number | null): T {
  if (minuto === undefined) return { ...e, fecha }
  if (minuto === null) return { ...e, fecha, hora: null, minutos: null }
  const inicio = Math.min(MINUTOS_DIA - SALTO, Math.max(0, aSalto(minuto)))
  return { ...e, fecha, hora: aHora(inicio), minutos: e.minutos ?? DURACION }
}

/** Minutos desde el principio del día del evento hasta un momento de otro día. */
const desdeSuDia = (e: Pick<Evento, 'fecha'>, dia: Fecha, minuto: number): number => (aNumero(dia) - aNumero(e.fecha)) * MINUTOS_DIA + minuto

/** A cuántos minutos de su inicio se ha agarrado. Sin hora, por el principio. */
export const agarre = (e: Evento, dia: Fecha, minuto: number): number => (e.hora === null ? 0 : desdeSuDia(e, dia, minuto) - aMinutos(e.hora))

/** Soltarlo en la semana sin que salte: lo que queda bajo el ratón es el punto por el que se agarró. */
export function soltar<T extends EventoNuevo>(e: T, dia: Fecha, minuto: number, agarrado: number): T {
  const total = aSalto(minuto - agarrado)
  return mover(e, sumarDias(dia, Math.floor(total / MINUTOS_DIA)), ((total % MINUTOS_DIA) + MINUTOS_DIA) % MINUTOS_DIA)
}

/** Llevar el final hasta ahí, aunque sea ya del día siguiente. */
export const estirarHasta = <T extends EventoNuevo>(e: T, dia: Fecha, minuto: number): T => (e.hora === null ? e : estirar(e, desdeSuDia(e, dia, minuto) - aMinutos(e.hora)))

/** El hueco que se marca arrastrando, en cualquiera de los dos sentidos. Un clic suelto es una hora. */
export function hueco(dia: Fecha, desde: number, hasta: number | null): EventoNuevo {
  const nuevo = { titulo: '', clase: 'evento' as const, fecha: dia, nota: '', tarea: null }
  if (hasta === null) return { ...nuevo, hora: aHora(Math.min(MINUTOS_DIA - 30, Math.floor(desde / 30) * 30)), minutos: DURACION }
  const [a, b] = [Math.min(desde, hasta), Math.max(desde, hasta)].map(aSalto) as [number, number]
  const inicio = Math.min(a, MINUTOS_DIA - SALTO)
  return { ...nuevo, hora: aHora(inicio), minutos: Math.max(SALTO, b - inicio) }
}

/** «16:30», «16.30», «1630» o «16». `null` si no es una hora. */
export function leerHora(texto: string): string | null {
  const m = /^(\d{1,2})(?:[:.h]?([0-5]\d))?h?$/.exec(texto.replace(/\s/g, ''))
  return m && Number(m[1]) < 24 ? `${m[1]!.padStart(2, '0')}:${m[2] ?? '00'}` : null
}

/** De una hora a otra. Si la segunda no es posterior, es la del día siguiente. */
export const minutosEntre = (desde: string, hasta: string): number => (aMinutos(hasta) - aMinutos(desde) + MINUTOS_DIA) % MINUTOS_DIA || MINUTOS_DIA

/** Lo escrito en «Desde» y «Hasta», y lo que dura. */
export interface Horas {
  desde: string
  hasta: string
  minutos: number
}
/**
 * Al cambiar el principio, el final lo sigue y dura lo mismo; al cambiar el final, cambia lo que dura. La duración
 * se guarda aparte: mientras se borra y se reescribe una hora hay momentos en que no se puede calcular.
 */
export function cambiarHoras(h: Horas, campo: 'desde' | 'hasta', texto: string): Horas {
  const nuevas = { ...h, [campo]: texto }
  const [de, a] = [leerHora(nuevas.desde), leerHora(nuevas.hasta)]
  if (campo === 'desde') return de ? { ...nuevas, hasta: aHora((aMinutos(de) + h.minutos) % MINUTOS_DIA) } : nuevas
  return de && a ? { ...nuevas, minutos: minutosEntre(de, a) } : nuevas
}

/** La primera hora que se dibuja en la semana: las 8, o antes si hay algo más temprano. */
export function primeraHora(eventos: readonly Evento[], dias: readonly Fecha[]): number {
  return Math.floor(Math.min(8 * 60, ...dias.flatMap((d) => colocar(eventos, d).map((c) => c.desde))) / 60)
}

/** La pausa que se pinta ese día. Una sin fecha de fin llega solo hasta hoy: nadie sabe si seguirá. */
export const pausaEn = (pausas: readonly Pausa[], dia: Fecha, hoy: Fecha): Pausa | undefined => pausasDe(pausas, dia).find((p) => p.hasta !== null || dia <= hoy)

export interface CuentaAtras {
  /** Lo que se lee en grande: un número, si lo hay. */
  numero: number | null
  texto: string
  /** Un día o menos. */
  cerca: boolean
}
/** «En 6 días», «mañana», «en 3 h», «en 20 min» o «ahora». `ahora` es `HH:MM`. */
export function cuentaAtras(e: Evento, hoy: Fecha, ahora: string): CuentaAtras {
  const dias = faltan(e, hoy)
  if (dias > 1) return { numero: dias, texto: tx.calendario.cuenta.dias, cerca: false }
  if (dias === 1) return { numero: null, texto: tx.reloj.manana, cerca: true }
  if (dias < 0) return { numero: null, texto: tx.calendario.cuenta.ahora, cerca: true }
  if (e.hora === null) return { numero: null, texto: tx.reloj.hoy, cerca: true }
  const minutos = aMinutos(e.hora) - aMinutos(ahora)
  if (minutos <= 0) return { numero: null, texto: tx.calendario.cuenta.ahora, cerca: true }
  return minutos < 60 ? { numero: minutos, texto: 'min', cerca: true } : { numero: Math.floor(minutos / 60), texto: 'h', cerca: true }
}

/** Cambiar cuánto dura. Uno de todo el día no se puede estirar. */
export const estirar = <T extends EventoNuevo>(e: T, minutos: number): T =>
  e.hora === null ? e : { ...e, minutos: Math.min(MINUTOS_DIA, Math.max(SALTO, aSalto(minutos))) }

export interface Colocado {
  evento: Evento
  /** Minutos desde las 00:00 de ese día. */
  desde: number
  hasta: number
  /** Los que coinciden se reparten el ancho. */
  columna: number
  columnas: number
}

/** Dónde se dibuja cada evento con hora de un día en la vista de semana, incluido lo que viene de la noche anterior. */
export function colocar(eventos: readonly Evento[], dia: Fecha): Colocado[] {
  const n = aNumero(dia)
  const tramos = eventos.flatMap((evento): Colocado[] => {
    if (evento.hora === null || evento.minutos === null) return []
    const inicio = (aNumero(evento.fecha) - n) * MINUTOS_DIA + aMinutos(evento.hora)
    const final = inicio + evento.minutos
    return final <= 0 || inicio >= MINUTOS_DIA ? [] : [{ evento, desde: Math.max(0, inicio), hasta: Math.min(MINUTOS_DIA, final), columna: 0, columnas: 1 }]
  }).sort((a, b) => a.desde - b.desde || b.hasta - a.hasta || a.evento.id - b.evento.id)

  // Un grupo son los que se pisan entre sí, aunque sea a través de otro: todos con el mismo ancho.
  let grupo: Colocado[] = []
  let finGrupo = 0
  const cerrar = () => {
    const columnas = 1 + Math.max(0, ...grupo.map((c) => c.columna))
    for (const c of grupo) c.columnas = columnas
    grupo = []
  }
  for (const t of tramos) {
    if (grupo.length && t.desde >= finGrupo) cerrar()
    const ocupadas = new Set(grupo.filter((c) => c.hasta > t.desde).map((c) => c.columna))
    while (ocupadas.has(t.columna)) t.columna++
    finGrupo = grupo.length ? Math.max(finGrupo, t.hasta) : t.hasta
    grupo.push(t)
  }
  cerrar()
  return tramos
}

/** Lo que no cabe a la misma hora, junto: se pinta como un «+N». */
export interface Monton { desde: number; hasta: number; cuantos: number }

/**
 * Con muchos a la vez, las columnas salen tan estrechas que no se lee ninguna: se dejan `maximo` y el resto se
 * amontona al lado, en una franja. `fijo` es el que se está arrastrando, que tiene que verse siempre.
 */
export function amontonar(colocados: readonly Colocado[], maximo: number, fijo?: number): { sueltos: (Colocado & { junto?: boolean })[]; montones: Monton[] } {
  const sueltos: (Colocado & { junto?: boolean })[] = []
  const montones: Monton[] = []
  for (const c of colocados) {
    if (c.columnas <= maximo) sueltos.push(c)
    else if (c.columna < maximo || c.evento.id === fijo) sueltos.push({ ...c, columna: Math.min(c.columna, maximo - 1), columnas: maximo, junto: true })
    else {
      const ultimo = montones.at(-1)
      if (ultimo && c.desde < ultimo.hasta) {
        ultimo.hasta = Math.max(ultimo.hasta, c.hasta)
        ultimo.cuantos++
      } else montones.push({ desde: c.desde, hasta: c.hasta, cuantos: 1 })
    }
  }
  return { sueltos, montones }
}

const CLASES: Readonly<Record<Idioma, readonly (readonly [RegExp, ClaseEvento])[]>> = {
  es: [
    [/\bex[aá]men(es)?\b|\bparcial\b/i, 'examen'],
    [/\bentregar?\b/i, 'entrega'],
    [/\bcita\b|\bdentista\b|\bm[eé]dico\b/i, 'cita'],
  ],
  en: [
    [/\bappointment\b|\bdentist\b|\bdoctor\b|\bGP\b|\b(blood|eye|hearing) test\b/i, 'cita'],
    // «Test» solo al final: «Maths test» es un examen y «Test the printer» no.
    [/\bexams?\b|\bmid-?terms?\b|\btest$/i, 'examen'],
    [/\bdeadline\b|\bhand in\b|\bdue\b|\bsubmit\b/i, 'entrega'],
  ],
}
export const adivinarClase = (titulo: string): ClaseEvento => CLASES[idioma].find(([r]) => r.test(titulo))?.[1] ?? 'evento'

/** «Dentista jue 16:30». Sin día escrito, es en el que se estaba. */
export function eventoDeLinea(linea: string, hoy: Fecha, dia: Fecha): EventoNuevo {
  const { texto, fecha, hora } = leerLinea(linea, hoy)
  return { titulo: texto, clase: adivinarClase(texto), fecha: fecha ?? dia, hora, minutos: hora ? DURACION : null, nota: '', tarea: null }
}

/** Lo que tenía fecha en Cuando pueda, listo para el calendario. */
export const eventoDePendiente = (p: Pendiente): EventoNuevo | null =>
  p.fecha === null || p.hecho !== null ? null : { titulo: p.texto, clase: adivinarClase(p.texto), fecha: p.fecha, hora: p.hora, minutos: p.hora ? DURACION : null, nota: '', tarea: 'pendiente' }

/** El motivo por el que no se puede guardar, o `null`. */
export function problemaEvento(e: EventoNuevo): string | null {
  if (!e.titulo.trim()) return tx.calendario.problema.sinTitulo
  if (e.titulo.length > 300) return tx.calendario.problema.tituloLargo
  if (!e.fecha || e.fecha < '1900-01-01') return tx.comun.ponFecha
  if (e.hora !== null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(e.hora)) return tx.calendario.problema.hora
  if (e.hora !== null && (e.minutos === null || e.minutos < 5)) return tx.calendario.problema.corto
  if (e.minutos !== null && e.minutos > MINUTOS_DIA) return tx.calendario.problema.largo
  return null
}
