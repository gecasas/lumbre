import { useEffect, useMemo } from 'react'
import { useApp } from '../estado/contexto'
import { MALAGA, type Ciudad } from './ciudad'
import { calcularTramos, claveTramos, direccionHistorico, escribirTramos, esMalaga, leerTramos, TRAMOS_MALAGA, type Tramos } from './tramos'

/** Después del tiempo, que corre más prisa. */
const ESPERA = 4000
/** Lo ya intentado en esta sesión: si falla, se prueba otra vez al abrir la app. */
const intentadas = new Set<string>()

/** Los tramos de la ciudad. Hasta que se sepan, o si no se pueden saber, los de Málaga. */
export function useTramos(listo: boolean, ciudad: Ciudad): Tramos {
  const { ajustes, tienda } = useApp()
  const clave = claveTramos(ciudad)
  const texto = ajustes.get(clave)
  const guardados = useMemo(() => leerTramos(texto), [texto])
  const hacenFalta = listo && !guardados && !esMalaga(ciudad, MALAGA)
  useEffect(() => {
    if (!hacenFalta || intentadas.has(clave)) return
    const espera = setTimeout(() => {
      intentadas.add(clave)
      fetch(direccionHistorico(ciudad, new Date().getFullYear()), { signal: AbortSignal.timeout(20_000), credentials: 'omit', referrerPolicy: 'no-referrer' })
        .then(async (r) => (r.ok ? calcularTramos(await r.json()) : null))
        .then((t) => t && tienda.ajustar(clave, escribirTramos(t)))
        .catch(() => undefined)
    }, ESPERA)
    return () => clearTimeout(espera)
  }, [hacenFalta, clave, ciudad, tienda])
  return guardados ?? TRAMOS_MALAGA
}
