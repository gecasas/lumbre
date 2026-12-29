/** Lo que llega de Open-Meteo, reducido a lo que se enseña. Funciones puras: ni red ni reloj propio. */
import { diaDelSol, diaSolar, type Lugar } from '../paisaje/astros'
import type { Tiempo } from '../paisaje/escena'
import { aFecha, aNumero, sumarDias, type Fecha } from '../reloj/fechas'

export const CLAVE_PARTE = 'tiempo.parte'
export const MINUTO = 60_000
/** Nunca se pregunta más a menudo. */
export const CADA = 30 * MINUTO
/** Con el parte más viejo que esto se avisa: ya ha fallado algún intento. */
const VIEJO = CADA + 10 * MINUTO
/** El cielo de hace medio día ya no dice nada: se dibuja despejado. */
const CADUCO = 12 * 60 * MINUTO

export interface Parte {
  /** Cuándo se pidió, en milisegundos. */
  pedido: number
  /** Código WMO del cielo. */
  codigo: number
  /** El día en que se pidió, por el sol de la ciudad. */
  dia: Fecha
  /** Medias de temperatura: noche anterior, día, noche, día siguiente y noche siguiente. */
  medias: (number | null)[]
  /** Viento medio, en km/h. `null` si no se sabe. */
  viento: number | null
}

export const direccion = (l: Lugar): string =>
  `https://api.open-meteo.com/v1/forecast?latitude=${l.latitud.toFixed(2)}&longitude=${l.longitud.toFixed(2)}` +
  '&current=weather_code,wind_speed_10m&hourly=temperature_2m&timeformat=unixtime&past_days=1&forecast_days=3'

/** Del amanecer a la puesta, o de la puesta al amanecer siguiente. */
function tramo(dia: Fecha, deNoche: boolean, lugar: Lugar): [number, number] {
  const en = (f: Fecha) => diaSolar(aNumero(f), lugar)
  const hoy = en(dia)
  return deNoche ? [hoy.puesta.getTime(), en(sumarDias(dia, 1)).amanecer.getTime()] : [hoy.amanecer.getTime(), hoy.puesta.getTime()]
}

interface Respuesta {
  current?: { weather_code?: unknown; wind_speed_10m?: unknown }
  hourly?: { time?: unknown; temperature_2m?: unknown }
}

/** `null` si la respuesta no es la que se espera: más vale lo anterior que un dato inventado. */
export function interpretar(respuesta: unknown, ahora: Date, lugar: Lugar): Parte | null {
  const { current, hourly } = (respuesta ?? {}) as Respuesta
  const codigo = current?.weather_code
  const [horas, grados] = [hourly?.time, hourly?.temperature_2m]
  if (typeof codigo !== 'number' || !Array.isArray(horas) || !Array.isArray(grados)) return null
  const dia = aFecha(diaDelSol(ahora, lugar))
  const media = (f: Fecha, deNoche: boolean) => {
    const [desde, hasta] = tramo(f, deNoche, lugar)
    const dentro = grados.filter((g, i): g is number => typeof g === 'number' && Number(horas[i]) * 1000 >= desde && Number(horas[i]) * 1000 < hasta)
    return dentro.length ? Math.round((dentro.reduce((a, g) => a + g, 0) / dentro.length) * 10) / 10 : null
  }
  const manana = sumarDias(dia, 1)
  const viento = typeof current?.wind_speed_10m === 'number' ? Math.round(current.wind_speed_10m) : null
  return { pedido: ahora.getTime(), codigo, dia, medias: [media(sumarDias(dia, -1), true), media(dia, false), media(dia, true), media(manana, false), media(manana, true)], viento }
}

const numero = (t: string) => (t === '' || !Number.isFinite(Number(t)) ? null : Number(t))
/** Cabe en un ajuste: así viaja con el resto de los datos sin tabla propia. */
export const escribirParte = (p: Parte): string => [p.pedido, p.codigo, p.dia, ...p.medias.map((m) => m ?? ''), p.viento ?? ''].join('|')
export function leerParte(texto: string | undefined): Parte | null {
  const [pedido, codigo, dia, ...resto] = (texto ?? '').split('|')
  const medias = resto.slice(0, 5)
  // El de antes de la fase 6 no llevaba viento.
  if ((resto.length !== 5 && resto.length !== 6) || !/^\d{4}-\d\d-\d\d$/.test(dia!) || !Number(pedido) || !Number.isInteger(Number(codigo))) return null
  return { pedido: Number(pedido), codigo: Number(codigo), dia: dia!, medias: medias.map((m) => numero(m)), viento: numero(resto[5] ?? '') }
}

/** Códigos WMO, como los explica Open-Meteo. */
export function tiempoDe(codigo: number): Tiempo {
  if (codigo >= 95) return 'tormenta'
  if ((codigo >= 71 && codigo <= 77) || codigo === 85 || codigo === 86) return 'nieve'
  if (codigo >= 51) return 'lluvia'
  if (codigo >= 45) return 'niebla'
  return codigo === 3 ? 'cubierto' : codigo === 2 ? 'nuboso' : 'despejado'
}

/** La media de las horas de día o, desde la puesta hasta el amanecer, la de la noche. */
export function temperatura(p: Parte, ahora: Date, lugar: Lugar): { grados: number; deNoche: boolean } | null {
  for (const [i, grados] of p.medias.entries()) {
    const deNoche = i % 2 === 0
    const [desde, hasta] = tramo(sumarDias(p.dia, Math.floor((i - 1) / 2)), deNoche, lugar)
    if (ahora.getTime() >= desde && ahora.getTime() < hasta) return grados === null ? null : { grados: Math.round(grados), deNoche }
  }
  return null
}

const edad = (p: Parte, ahora: Date) => ahora.getTime() - p.pedido
/** Un parte «del futuro» es que se cambió el reloj del equipo: tampoco vale. */
export const tocaPedir = (p: Parte | null, ahora: Date): boolean => !p || edad(p, ahora) >= CADA || edad(p, ahora) < 0
export const sinActualizar = (p: Parte, ahora: Date): boolean => edad(p, ahora) > VIEJO
/** Desde aquí el viento manda más que las nubes: mueve ramas grandes y cuesta llevar un paraguas. */
export const VENTOSO = 39
/** El tiempo que hace, o `null` si no se sabe. */
export function cieloSabido(p: Parte | null, ahora: Date): Tiempo | null {
  if (!p || edad(p, ahora) >= CADUCO) return null
  const cielo = tiempoDe(p.codigo)
  return (p.viento ?? 0) >= VENTOSO && ['despejado', 'nuboso', 'cubierto'].includes(cielo) ? 'viento' : cielo
}
/** Para el dibujo, que alguno necesita. */
export const cieloDe = (p: Parte | null, ahora: Date): Tiempo => cieloSabido(p, ahora) ?? 'despejado'
