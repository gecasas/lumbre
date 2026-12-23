import type { Fecha } from './fechas'

/** Qué día se está viendo. `sigueAHoy` distingue «estoy en hoy» de «he ido a mirar ese día». */
export interface DiaVisto {
  dia: Fecha
  sigueAHoy: boolean
}

export const irA = (dia: Fecha, hoy: Fecha): DiaVisto => ({ dia, sigueAHoy: dia === hoy })

/**
 * Se llama al cambiar el día y al cerrar un formulario. A medianoche pasa al día nuevo, salvo que
 * se esté viendo otro o haya un formulario a medias; en ese caso, pasa al cerrarlo.
 */
export function alDia(visto: DiaVisto, hoy: Fecha, formularioAMedias: boolean): DiaVisto {
  if (visto.dia === hoy ? visto.sigueAHoy : !visto.sigueAHoy || formularioAMedias) return visto
  return { dia: hoy, sigueAHoy: true }
}
