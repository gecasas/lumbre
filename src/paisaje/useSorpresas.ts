import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useApp } from '../estado/contexto'
import { evaluar } from '../habitos/racha'
import { aplicar, leerSimulacion } from '../reloj/simulacion'
import { alturaSol, type Lugar } from './astros'
import { CATALOGO } from './catalogo'
import { anotarSalida, CLAVE_DESDE, claveSorpresa, elegir, instante, leerHistorial } from './cuando'
import type { Tiempo } from './escena'
import { alForzar, forzar, hayForzado, leerForzado } from './forzado'
import type { Actuacion } from './Paisaje'
import type { Sorpresa } from './sorpresa'

const MINUTO = 60_000
/** Los fuegos esperan a que se haga de noche, o hasta un par de días. */
const CIEN = [100, 101, 102]

/** Qué sorpresa hay en marcha. Las de verdad se recuerdan; las del panel secreto no dejan rastro. */
export function useSorpresas(listo: boolean, tiempo: Tiempo, lugar: Lugar): Actuacion | null {
  const { tienda, ajustes, habitos, pausas, hoy } = useApp()
  const forzado = useSyncExternalStore(alForzar, leerForzado)
  const [natural, setNatural] = useState<Sorpresa | null>(null)
  // Lo que se mira una vez por minuto, sin reiniciar el reloj cada vez que cambia algo.
  const estado = useRef({ listo, tiempo, lugar, ajustes, habitos, pausas, hoy, natural })
  useEffect(() => {
    estado.current = { listo, tiempo, lugar, ajustes, habitos, pausas, hoy, natural }
  })

  useEffect(() => {
    const reloj = setInterval(() => {
      const e = estado.current
      if (!e.listo || e.natural || document.hidden || scrollY > 200 || hayForzado(leerForzado())) return
      // Con el movimiento reducido la escena está quieta: no habría nada que ver.
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const ahora = aplicar(new Date(), leerSimulacion())
      const desde = e.ajustes.get(CLAVE_DESDE)
      if (!desde) return tienda.ajustar(CLAVE_DESDE, instante(ahora))
      const momento = {
        mes: ahora.getMonth() + 1, dia: ahora.getDate(), hora: ahora.getHours(), noche: alturaSol(ahora, e.lugar) < -5, tiempo: e.tiempo,
        cienDias: e.habitos.some((h) => CIEN.includes(evaluar(h, e.pausas, e.hoy, e.hoy).racha)),
      }
      setNatural(elegir(CATALOGO, leerHistorial(e.ajustes), desde, momento, ahora, Math.random))
    }, MINUTO)
    return () => clearInterval(reloj)
  }, [tienda])

  // Forzar cualquier cosa quita la que hubiera: nunca hay dos.
  useEffect(() => alForzar(() => hayForzado(leerForzado()) && setNatural(null)), [])

  const pedida = forzado.sorpresa
  return useMemo((): Actuacion | null => {
    if (pedida) {
      const sorpresa = CATALOGO.find((s) => s.id === pedida.id)
      return sorpresa ? { sorpresa, forma: pedida.forma, alAcabar: () => forzar({ sorpresa: null }) } : null
    }
    if (!natural) return null
    return {
      sorpresa: natural,
      alVer: () => {
        const historial = leerHistorial(estado.current.ajustes)
        tienda.ajustar(claveSorpresa(natural.id), anotarSalida(historial.get(natural.id), aplicar(new Date(), leerSimulacion())))
      },
      alAcabar: () => setNatural(null),
    }
  }, [pedida, natural, tienda])
}
