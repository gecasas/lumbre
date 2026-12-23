import { useEffect, useState, useSyncExternalStore } from 'react'
import { alSimular, aplicar, leerSimulacion } from './simulacion'

/** La hora actual, renovada justo al cambiar el minuto y al volver a la ventana. */
export function useAhora(): Date {
  const [real, setReal] = useState(() => new Date())
  const simulacion = useSyncExternalStore(alSimular, leerSimulacion)
  const { desfase } = simulacion
  useEffect(() => {
    let espera = 0
    const renovar = () => {
      clearTimeout(espera)
      setReal(new Date())
      espera = window.setTimeout(renovar, 60_000 - ((Date.now() + leerSimulacion().desfase) % 60_000) + 20)
    }
    renovar()
    document.addEventListener('visibilitychange', renovar)
    return () => {
      clearTimeout(espera)
      document.removeEventListener('visibilitychange', renovar)
    }
  }, [desfase])
  return aplicar(real, simulacion)
}
