import { leerLinea } from '../hoy/pendientes'
import type { Pendiente } from '../hoy/tipos'
import { aFecha, aNumero, diaSemana, sumarDias, type Fecha } from '../reloj/fechas'
import type { ClaseEvento, Evento, EventoNuevo } from './tipos'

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

/** Los de todo el día, primero. */
export function comparar(a: Evento, b: Evento): number {
  const clave = (e: Evento) => `${e.fecha} ${e.hora ?? ''}`
  return clave(a) < clave(b) ? -1 : clave(a) > clave(b) ? 1 : a.id - b.id
}

/** Cuándo acaba. A las 23:30 y dos horas, acaba el día siguiente a la 1:30. */
export function fin(e: Pick<Evento, 'fecha' | 'hora' | 'minutos'>): { fecha: Fecha; hora: string | null } {
  if (e.hora === null || e.minutos === null) return { fecha: e.fecha, hora: null }
  const total = aMinutos(e.hora) + e.minutos
  return { fecha: sumarDias(e.fecha, Math.floor(total / MINUTOS_DIA)), hora: aHora(total % MINUTOS_DIA) }
}

/** Lo que queda por delante: lo de hoy sigue saliendo hasta que acaba. `ahora` es `HH:MM`. */
export function proximos(eventos: readonly Evento[], hoy: Fecha, ahora: string, cuantos: number): Evento[] {
  const queda = (e: Evento) => {
    const f = fin(e)
    return f.fecha > hoy || (f.fecha === hoy && (f.hora === null || f.hora > ahora))
  }
  return eventos.filter(queda).sort(comparar).slice(0, cuantos)
}

/** Días que faltan. Negativo si ya empezó otro día. */
export const faltan = (e: Pick<Evento, 'fecha'>, hoy: Fecha): number => aNumero(e.fecha) - aNumero(hoy)

/** Llevarlo a otro día, y a otra hora si se suelta en la semana. Con `null` pasa a ser de todo el día. */
export function mover<T extends EventoNuevo>(e: T, fecha: Fecha, minuto?: number | null): T {
  if (minuto === undefined) return { ...e, fecha }
  if (minuto === null) return { ...e, fecha, hora: null, minutos: null }
  const inicio = Math.min(MINUTOS_DIA - SALTO, Math.max(0, aSalto(minuto)))
  return { ...e, fecha, hora: aHora(inicio), minutos: e.minutos ?? DURACION }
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

const CLASES: readonly (readonly [RegExp, ClaseEvento])[] = [
  [/\bex[aá]men(es)?\b|\bparcial\b/i, 'examen'],
  [/\bentregar?\b/i, 'entrega'],
  [/\bcita\b|\bdentista\b|\bm[eé]dico\b/i, 'cita'],
]
export const adivinarClase = (titulo: string): ClaseEvento => CLASES.find(([r]) => r.test(titulo))?.[1] ?? 'evento'

/** «Dentista jue 16:30». Sin día escrito, es en el que se estaba. */
export function eventoDeLinea(linea: string, hoy: Fecha, dia: Fecha): EventoNuevo {
  const { texto, fecha, hora } = leerLinea(linea, hoy)
  return { titulo: texto, clase: adivinarClase(texto), fecha: fecha ?? dia, hora, minutos: hora ? DURACION : null, nota: '' }
}

/** Lo que tenía fecha en Cuando pueda, listo para el calendario. */
export const eventoDePendiente = (p: Pendiente): EventoNuevo | null =>
  p.fecha === null || p.hecho !== null ? null : { titulo: p.texto, clase: adivinarClase(p.texto), fecha: p.fecha, hora: p.hora, minutos: p.hora ? DURACION : null, nota: '' }

/** El motivo por el que no se puede guardar, o `null`. */
export function problemaEvento(e: EventoNuevo): string | null {
  if (!e.titulo.trim()) return 'Ponle un título.'
  if (e.titulo.length > 300) return 'El título es demasiado largo.'
  if (!e.fecha || e.fecha < '1900-01-01') return 'Pon una fecha.'
  if (e.hora !== null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(e.hora)) return 'La hora no es válida.'
  if (e.hora !== null && (e.minutos === null || e.minutos < 5)) return 'Tiene que durar al menos 5 minutos.'
  if (e.minutos !== null && e.minutos > MINUTOS_DIA) return 'No puede durar más de un día.'
  return null
}
