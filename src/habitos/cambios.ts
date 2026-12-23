import { aFecha, aNumero, sumarDias, type Fecha } from '../reloj/fechas'
import { evaluar, evaluarRango } from './racha'
import type { Config, Historial, Pausa, TipoHabito } from './tipos'

/** La configuración que vale hoy, o la primera si el hábito aún no ha empezado. */
export const configVigente = (h: Historial, hoy: Fecha): Config => h.configs.filter((c) => c.desde <= hoy).at(-1) ?? h.configs[0]!

/** Un cambio de días, margen, meta o archivo: vale de hoy en adelante. `null` si no cambia nada. */
export function cambiarConfig(h: Historial, cambio: Partial<Omit<Config, 'desde'>>, hoy: Fecha): Config | null {
  // La última puede ser posterior a hoy si el hábito aún no ha empezado o se ha atrasado el reloj.
  const ultima = h.configs.at(-1)!
  const nueva = { ...ultima, ...cambio, desde: hoy > ultima.desde ? hoy : ultima.desde }
  const igual = nueva.activo === ultima.activo && nueva.dias === ultima.dias && nueva.margen === ultima.margen && nueva.meta === ultima.meta
  return igual ? null : nueva
}

export interface RachaPrevia {
  registros: [Fecha, number][]
  /** La racha con la que quedaría el hábito al confirmar. */
  racha: number
  desde: Fecha
  hasta: Fecha
  /** Días del periodo que caen en una pausa: no se marcan. */
  enPausa: number
}

/** «Ya llevaba esta racha»: lo que se marcaría al crear un hábito con inicio pasado. `null` si no procede. */
export function rachaPrevia(tipo: TipoHabito, config: Config, pausas: readonly Pausa[], hoy: Fecha): RachaPrevia | null {
  if (tipo === 'dejar' || config.desde >= hoy) return null
  const hasta = sumarDias(hoy, -1)
  const vacio: Historial = { tipo, configs: [config], registros: new Map() }
  const dias = evaluarRango(vacio, pausas, config.desde, hasta, hoy)
  const registros = dias
    // Sin nada marcado no hay racha que perder, así que `enHoy` son justo los días que tocan.
    .filter((s) => s.enHoy && s.estado !== 'pausa')
    .map((s): [Fecha, number] => [s.dia, config.meta])
  const { racha } = evaluar({ ...vacio, registros: new Map(registros) }, pausas, hoy, hoy)
  return { registros, racha, desde: config.desde, hasta, enPausa: dias.filter((s) => s.estado === 'pausa').length }
}

/** Hasta qué día se puede retrasar el inicio: antes del primer cambio de configuración. */
export const inicioMaximo = (h: Historial): Fecha | null => (h.configs[1] ? aFecha(aNumero(h.configs[1].desde) - 1) : null)
