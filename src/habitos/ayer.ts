import { sumarDias, type Fecha } from '../reloj/fechas'
import { evaluar, evaluarRango, type Situacion } from './racha'
import type { Habito, Pausa } from './tipos'

/** Ayer salía en la lista, no se anotó nada y todavía no se ha contestado. */
export function ayerSinMarcar(h: Habito, pausas: readonly Pausa[], hoy: Fecha): boolean {
  const ayer = sumarDias(hoy, -1)
  if (h.tipo === 'dejar' || !h.configs.at(-1)!.activo || h.registros.has(ayer) || h.noHechos.has(ayer)) return false
  const s = evaluar(h, pausas, ayer, hoy)
  return s.enHoy && s.estado === 'fallo'
}

/** En pausa sale quieto y en azul grisáceo. */
export type ModoFuego = 'encendido' | 'apagado' | 'pausa'

export interface FuegoVisto {
  racha: number
  modo: ModoFuego
  /** La racha solo está perdida porque ayer quedó sin marcar, y aún se puede contestar. */
  pendienteDeAyer: boolean
}

export interface Vista {
  situacion: Situacion
  fuego: FuegoVisto
}

/** Lo que se enseña de un hábito un día concreto. La racha calculada no cambia; solo cómo se presenta. */
export function verHabito(h: Habito, pausas: readonly Pausa[], dia: Fecha, hoy: Fecha): Vista {
  const situacion = evaluar(h, pausas, dia, hoy)
  const { racha, estado } = situacion
  const ayer = sumarDias(hoy, -1)
  if ((dia === hoy || dia === ayer) && ayerSinMarcar(h, pausas, hoy)) {
    const [antes, despues] = evaluarRango(h, pausas, sumarDias(ayer, -1), ayer, hoy)
    if (antes!.racha > 0 && despues!.racha === 0)
      return { situacion, fuego: { racha: antes!.racha, modo: 'apagado', pendienteDeAyer: true } }
  }
  const apagado = racha === 0 || estado === 'pendiente' || estado === 'fallo' || estado === 'futuro'
  return { situacion, fuego: { racha, modo: estado === 'pausa' ? 'pausa' : apagado ? 'apagado' : 'encendido', pendienteDeAyer: false } }
}
