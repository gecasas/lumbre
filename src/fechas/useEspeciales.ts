import { useMemo } from 'react'
import { useApp } from '../estado/contexto'
import type { Fecha } from '../reloj/fechas'
import { useCiudad } from '../tiempo/useCiudad'
import { CLAVE_CUMPLE, CLAVE_FIESTAS, diasEspeciales, leerCumple, type DiaEspecial } from './especiales'
import { sitioDe } from './fiestas'

/** Lo que hay entre esos dos días, con los ajustes de ahora. */
export function useEspeciales(desde: Fecha, hasta: Fecha): ReadonlyMap<Fecha, DiaEspecial> {
  const { ajustes, vacaciones } = useApp()
  const ciudad = useCiudad()
  const cumple = leerCumple(ajustes.get(CLAVE_CUMPLE))
  const ocultas = ajustes.get(CLAVE_FIESTAS) === 'no'
  return useMemo(() => diasEspeciales(desde, hasta, { cumple, vacaciones, fiestas: ocultas ? null : sitioDe(ciudad) }), [desde, hasta, cumple, vacaciones, ocultas, ciudad])
}
