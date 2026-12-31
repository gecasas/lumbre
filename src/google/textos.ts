import { aNumero, fechaLocal } from '../reloj/fechas'
import { diaYMesCorto, relativoEnFrase } from '../reloj/textos'
import type { EstadoCalendario } from './estado'
import type { CalendarioGoogle, MotivoGoogle, PorReconectar } from './tipos'
import { tx } from '../idioma'

/** «hoy a las 10:32», «ayer a las 20:15», «el 23 dic a las 9:00». */
export function momento(ms: number, ahora: Date): string {
  const cuando = new Date(ms)
  const dia = fechaLocal(cuando)
  const cerca = aNumero(fechaLocal(ahora)) - aNumero(dia)
  const hora = `${cuando.getHours()}:${String(cuando.getMinutes()).padStart(2, '0')}`
  return cerca === 0 || cerca === 1 ? tx.google.momento.cerca(relativoEnFrase(dia, fechaLocal(ahora)), hora) : tx.google.momento.lejos(diaYMesCorto(dia), hora)
}

/** Hay que hacer algo: el enlace no vale o no está. Lo demás se arregla solo. */
export const pideEnlace = (m: MotivoGoogle | null): boolean => m === 'enlace' || m === 'sin_enlace'

export const textoFallo = (m: MotivoGoogle): string => tx.google.fallos[m]

const enLista = (cuales: readonly string[]): string => (cuales.length > 1 ? tx.comun.y(cuales.slice(0, -1).join(', '), cuales.at(-1)!) : cuales[0]!)

/** Los que vienen de la otra Lumbre sin su enlace. Al menos uno. */
export const textoMudados = (nombres: readonly string[]): string => tx.lugar.reconecta(enLista(nombres.map((n) => tx.comun.entreComillas(n))))

/** Antes de restaurar o importar. Vacío si ninguno pierde su enlace. */
export function textoReconectar({ nombres, sinNombre }: PorReconectar): string {
  const cuales = nombres.map((n) => tx.comun.entreComillas(n))
  if (sinNombre) cuales.push(tx.google.sinNombre(sinNombre))
  if (!cuales.length) return ''
  return tx.google.reconectar(enLista(cuales), nombres.length + sinNombre === 1)
}

/** Lo que se dice de un calendario en Ajustes. */
export function textoEstado(e: EstadoCalendario | undefined, ahora: Date): string {
  const actualizado = e?.actualizado ? tx.google.actualizado(momento(e.actualizado, ahora)) : ''
  if (!e?.fallo) return actualizado || tx.google.sinDescargar
  return `${textoFallo(e.fallo)}${actualizado && ` ${actualizado}`}`
}

/** Una línea para el pie del calendario: desde cuándo es lo que se ve y si algo ha fallado. */
export function resumenGoogle(calendarios: readonly CalendarioGoogle[], estados: ReadonlyMap<number, EstadoCalendario>, ahora: Date): string {
  const suyos = calendarios.filter((c) => c.visible).map((c) => estados.get(c.id))
  const fechas = suyos.flatMap((e) => (e?.actualizado ? [e.actualizado] : []))
  const fallo = suyos.find((e) => e?.fallo && !pideEnlace(e.fallo))?.fallo
  // De varios, el más atrasado: no se puede prometer más.
  const cuando = fechas.length ? momento(Math.min(...fechas), ahora) : null
  return `${fallo ? `${textoFallo(fallo)} ` : ''}${tx.google.resumen(cuando)}`
}
