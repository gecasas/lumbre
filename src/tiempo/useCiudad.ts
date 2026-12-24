import { useMemo } from 'react'
import { useApp } from '../estado/contexto'
import { CLAVE_CIUDAD, leerCiudad, type Ciudad } from './ciudad'

export function useCiudad(): Ciudad {
  const texto = useApp().ajustes.get(CLAVE_CIUDAD)
  return useMemo(() => leerCiudad(texto), [texto])
}
