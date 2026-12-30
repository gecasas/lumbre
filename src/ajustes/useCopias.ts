import { useCallback, useEffect, useRef, useState } from 'react'
import type { Datos, EstadoCopias } from '../datos/datos'
import type { Aviso } from '../estado/contexto'
import type { Tienda } from '../estado/tienda'

/** Cómo van las dos carpetas. Se vuelve a mirar cuando cambia algo en la segunda. */
export function useEstadoCopias(tienda: Tienda) {
  const [estado, setEstado] = useState<EstadoCopias | null>(null)
  const releer = useCallback(() => void tienda.copias.estadoCopias().then(setEstado).catch(() => undefined), [tienda])
  useEffect(() => {
    releer()
    return tienda.copias.alCambiarCopias(releer)
  }, [tienda, releer])
  return { estado, setEstado, releer }
}
export type DatosCopias = Pick<Datos, 'estadoCopias' | 'copiarAhora' | 'elegirSegunda' | 'usarSegunda' | 'listarCopias' | 'listarSegunda' | 'porReconectar' | 'alCambiarCopias'>

/** Una vez por sesión, y sin prisa: la copia principal ya está hecha. */
export function useAvisoCopias(tienda: Tienda, libre: boolean, avisar: (a: Aviso) => void) {
  const [texto, setTexto] = useState<string | null>(null)
  const dicho = useRef(false)
  useEffect(() => {
    const mirar = () => void tienda.copias.estadoCopias().then(({ segunda: { clase } }) => {
      if (clase === 'no_disponible') setTexto('La segunda carpeta de copias no está. La copia de hoy sí está en la principal; la otra se pondrá al día cuando vuelva.')
      else if (clase === 'fallo') setTexto('No se ha podido copiar en la segunda carpeta. La copia principal está bien. Míralo en Ajustes.')
      else setTexto(null)
    }).catch(() => undefined)
    mirar()
    return tienda.copias.alCambiarCopias(mirar)
  }, [tienda])
  useEffect(() => {
    if (!texto || !libre || dicho.current) return
    dicho.current = true
    avisar({ texto })
  }, [texto, libre, avisar])
}
