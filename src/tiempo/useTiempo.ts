import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../estado/contexto'
import { CADA, DIRECCION, escribirParte, interpretar, leerParte, MINUTO, tocaPedir, type Parte } from './parte'

const CLAVE = 'tiempo.parte'
/** Que el arranque no compita con la red: primero se puede usar Hoy. */
const TRAS_ARRANCAR = 1500
/** Sin conexión no ha llegado a preguntarse nada: se vuelve a probar antes. */
const SIN_RED = 5 * MINUTO

/** Fuera del componente: al volver a Hoy no se pregunta otra vez. */
let noAntesDe = 0
let pidiendo = false

/** El último parte, y si el último intento falló. `ahora` es el reloj de verdad. */
export function useTiempo(listo: boolean): { parte: Parte | null; fallo: boolean } {
  const { ajustes, tienda } = useApp()
  const texto = ajustes.get(CLAVE)
  const parte = useMemo(() => leerParte(texto), [texto])
  const [fallo, setFallo] = useState(false)
  useEffect(() => {
    if (!listo) return
    const mirar = async () => {
      if (document.hidden || pidiendo || Date.now() < noAntesDe || !tocaPedir(parte, new Date())) return
      pidiendo = true
      noAntesDe = Date.now() + CADA
      try {
        const r = await fetch(DIRECCION, { signal: AbortSignal.timeout(10_000), credentials: 'omit', referrerPolicy: 'no-referrer' })
        const nuevo = r.ok ? interpretar(await r.json(), new Date()) : null
        setFallo(!nuevo)
        if (nuevo) tienda.ajustar(CLAVE, escribirParte(nuevo))
      } catch (e) {
        if ((e as Error).name !== 'TimeoutError') noAntesDe = Date.now() + SIN_RED
        setFallo(true)
      } finally {
        pidiendo = false
      }
    }
    const primera = setTimeout(() => void mirar(), TRAS_ARRANCAR)
    const reloj = setInterval(() => void mirar(), MINUTO)
    const alVolver = () => void mirar()
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      clearTimeout(primera)
      clearInterval(reloj)
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [listo, parte, tienda])
  return { parte, fallo }
}
