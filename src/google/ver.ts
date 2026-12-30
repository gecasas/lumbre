/** De lo que hay en los calendarios de Google a lo que se enseña cada día. Funciones puras. */
import { aFecha, aNumero, sumarDias, type Fecha } from '../reloj/fechas'
import type { Rango } from './leer'
import { esDeGoogle, type CalendarioGoogle, type EventoGoogle, type EventoVisto, type OcultoGoogle, type Ocurrencia } from './tipos'
import { tx } from '../idioma'

const MINUTOS_DIA = 1440
/** Uno sin duración también tiene que poder leerse. */
const MINIMO = 15
/** Lo que se lee siempre: de sobra para el mes, la semana y «Por delante». */
const [ATRAS, DELANTE, MARGEN] = [62, 370, 62]

/** Qué días hay que leer: los de siempre y, si se está mirando otra época, los de alrededor. */
export function rangosPara(hoy: Fecha, viendo: Rango | null): Rango[] {
  const base: Rango = [sumarDias(hoy, -ATRAS), sumarDias(hoy, DELANTE)]
  if (!viendo || (viendo[0] >= base[0] && viendo[1] <= base[1])) return [base]
  const otro: Rango = [sumarDias(viendo[0], -MARGEN), sumarDias(viendo[1], MARGEN)]
  if (otro[1] < base[0] || otro[0] > base[1]) return [base, otro]
  return [[otro[0] < base[0] ? otro[0] : base[0], otro[1] > base[1] ? otro[1] : base[1]]]
}

/** El mismo evento, el mismo número en todas las lecturas: si no, al actualizar parecerían otros. */
const numeros = new Map<string, number>()
function numeroDe(clave: string): number {
  let n = numeros.get(clave)
  // Negativos: los de Lumbre son positivos y el -1 es el que se está creando.
  if (n === undefined) numeros.set(clave, (n = -2 - numeros.size))
  return n
}

export const estaOculto = (ocultos: readonly OcultoGoogle[], calendarioId: number, o: Ocurrencia): boolean =>
  ocultos.some((x) => x.calendarioId === calendarioId && x.uid === o.ficha.uid && (x.ocurrencia === null || x.ocurrencia === o.clave))

/** Lo de los calendarios a la vista, sin lo oculto. Lo que dura días sale en cada uno de ellos. */
export function eventosDe(calendarios: readonly CalendarioGoogle[], leidos: ReadonlyMap<string, readonly Ocurrencia[]>, ocultos: readonly OcultoGoogle[], rangos: readonly Rango[]): EventoGoogle[] {
  const salida: EventoGoogle[] = []
  const usados = new Set<number>()
  for (const calendario of calendarios) {
    if (!calendario.visible) continue
    const suyos = ocultos.filter((x) => x.calendarioId === calendario.id)
    for (const o of leidos.get(calendario.clave) ?? []) {
      if (suyos.length && estaOculto(suyos, calendario.id, o)) continue
      const enDias = o.hora === null || o.minutos! >= MINUTOS_DIA
      const primero = aNumero(o.desde)
      const partes = enDias ? aNumero(o.hasta) - primero + 1 : 1
      const poner = (parte: number) => {
        let id = numeroDe(`${calendario.clave}\n${o.ficha.uid}\n${o.clave}\n${parte}`)
        for (let n = 2; usados.has(id); n++) id = numeroDe(`${calendario.clave}\n${o.ficha.uid}\n${o.clave}\n${parte}\n${n}`)
        usados.add(id)
        salida.push({
          id, titulo: o.ficha.titulo || tx.google.sinTitulo, clase: 'evento', fecha: aFecha(primero + parte - 1),
          hora: enDias ? null : o.hora, minutos: enDias ? null : Math.max(MINIMO, o.minutos!), nota: '', tarea: null,
          google: { calendario, ocurrencia: o, parte, partes },
        })
      }
      if (partes === 1) poner(1)
      // Uno de años enteros solo se reparte por los días que se han leído.
      else for (const [desde, hasta] of rangos) for (let n = Math.max(primero, aNumero(desde)); n <= Math.min(primero + partes - 1, aNumero(hasta)); n++) poner(n - primero + 1)
    }
  }
  return salida
}

/** Para «Por delante»: de cada serie, solo lo primero que venga. Si no, la clase de cada día lo taparía todo. */
export function unaVezCadaSerie<T extends EventoVisto>(ordenados: readonly T[]): T[] {
  const vistas = new Set<string>()
  return ordenados.filter((e) => {
    if (!esDeGoogle(e)) return true
    const serie = `${e.google.calendario.clave}\n${e.google.ocurrencia.ficha.uid}`
    return !vistas.has(serie) && vistas.add(serie)
  })
}

/** «De 10:00 a 11:30», «a las 10:00» o «todo el día», según lo que ponga en Google. */
export function horasDe({ hora, horaFin, minutos }: Ocurrencia): string {
  if (hora === null) return tx.calendario.todoElDia
  return minutos ? tx.calendario.horas(hora, horaFin!) : tx.google.aLas(hora)
}

/** El día de Google Calendar, en el navegador. */
export const paginaDe = (dia: Fecha): string => `https://calendar.google.com/calendar/r/day/${dia.split('-').map(Number).join('/')}`

/** Lo que hay que apuntar para no volver a verlo: ese día o la serie entera. */
export const paraOcultar = (e: EventoGoogle, todo: boolean): Omit<OcultoGoogle, 'id'> => ({
  calendarioId: e.google.calendario.id, uid: e.google.ocurrencia.ficha.uid, ocurrencia: todo ? null : e.google.ocurrencia.clave, titulo: e.titulo, fecha: e.google.ocurrencia.desde,
})
