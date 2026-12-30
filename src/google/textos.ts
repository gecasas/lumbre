import { fechaLocal } from '../reloj/fechas'
import { diaYMesCorto, relativo } from '../reloj/textos'
import type { EstadoCalendario } from './estado'
import type { CalendarioGoogle, MotivoGoogle, PorReconectar } from './tipos'

export const SOLO_SE_MIRA = 'Es de Google Calendar: aquí solo se mira. Para cambiarlo, púlsalo y ábrelo en Google.'

/** «hoy a las 10:32», «ayer a las 20:15», «el 23 dic a las 9:00». */
export function momento(ms: number, ahora: Date): string {
  const cuando = new Date(ms)
  const dia = fechaLocal(cuando)
  const cerca = relativo(dia, fechaLocal(ahora))
  const hora = `${cuando.getHours()}:${String(cuando.getMinutes()).padStart(2, '0')}`
  return `${cerca === 'Hoy' || cerca === 'Ayer' ? cerca.toLowerCase() : `el ${diaYMesCorto(dia)}`} a las ${hora}`
}

/** Hay que hacer algo: el enlace no vale o no está. Lo demás se arregla solo. */
export const pideEnlace = (m: MotivoGoogle | null): boolean => m === 'enlace' || m === 'sin_enlace'

const FALLOS: Record<MotivoGoogle, string> = {
  red: 'No hay conexión con Google.',
  enlace: 'Su enlace ya no vale. Puede que lo hayas restablecido en Google.',
  sin_enlace: 'Falta su enlace: no viaja en las copias, solo está en el llavero del ordenador donde lo pusiste.',
  llavero: 'El llavero del sistema está cerrado o no responde.',
  raro: 'Google ha contestado algo que no es un calendario.',
  ilegible: 'Lo que ha mandado Google no se entiende.',
}
export const textoFallo = (m: MotivoGoogle): string => FALLOS[m]

/** Antes de restaurar o importar. Vacío si ninguno pierde su enlace. */
export function textoReconectar({ nombres, sinNombre }: PorReconectar): string {
  const cuales = nombres.map((n) => `«${n}»`)
  if (sinNombre) cuales.push(sinNombre === 1 ? 'un calendario que ahora no puedo nombrar' : `${sinNombre} calendarios que ahora no puedo nombrar`)
  if (!cuales.length) return ''
  const lista = cuales.length > 1 ? `${cuales.slice(0, -1).join(', ')} y ${cuales.at(-1)}` : cuales[0]
  const [enlace, llevan] = nombres.length + sinNombre === 1 ? ['su enlace secreto', 'no lo llevan'] : ['sus enlaces secretos', 'no los llevan']
  return `Después tendrás que volver a conectar con Google ${lista}, pegando ${enlace}: las copias ${llevan}.`
}

/** Lo que se dice de un calendario en Ajustes. */
export function textoEstado(e: EstadoCalendario | undefined, ahora: Date): string {
  const actualizado = e?.actualizado ? `Actualizado ${momento(e.actualizado, ahora)}.` : ''
  if (!e?.fallo) return actualizado || 'Todavía sin descargar.'
  return `${textoFallo(e.fallo)}${actualizado && ` ${actualizado}`}`
}

/** Una línea para el pie del calendario: desde cuándo es lo que se ve y si algo ha fallado. */
export function resumenGoogle(calendarios: readonly CalendarioGoogle[], estados: ReadonlyMap<number, EstadoCalendario>, ahora: Date): string {
  const suyos = calendarios.filter((c) => c.visible).map((c) => estados.get(c.id))
  const fechas = suyos.flatMap((e) => (e?.actualizado ? [e.actualizado] : []))
  const fallo = suyos.find((e) => e?.fallo && !pideEnlace(e.fallo))?.fallo
  // De varios, el más atrasado: no se puede prometer más.
  const cuando = fechas.length ? `actualizado ${momento(Math.min(...fechas), ahora)}` : 'sin descargar todavía'
  return `${fallo ? `${textoFallo(fallo)} ` : ''}Google ${cuando}`
}
