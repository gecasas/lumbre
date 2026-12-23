import { useState } from 'react'

/** Para botones que guardan: impide pulsar dos veces y recoge el error para enseñarlo. */
export function useAccion() {
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ejecutar = async (accion: () => Promise<unknown>): Promise<void> => {
    setOcupado(true)
    setError(null)
    try {
      await accion()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setOcupado(false)
    }
  }
  return { ocupado, error, ejecutar }
}
