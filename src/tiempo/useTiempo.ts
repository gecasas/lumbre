import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../estado/contexto'
import { CLAVE_CIUDAD } from './ciudad'
import { CADA, direccion, escribirParte, interpretar, leerParte, MINUTO, tocaPedir, CLAVE_PARTE, type Parte } from './parte'
import { useCiudad } from './useCiudad'

/** Que el arranque no compita con la red: primero se puede usar Hoy. */
const TRAS_ARRANCAR = 1500
/** Sin conexión no ha llegado a preguntarse nada: se vuelve a probar antes. */
const SIN_RED = 5 * MINUTO

/** Fuera del componente: al volver a Hoy no se pregunta otra vez. */
let ultima = { ciudad: '', noAntesDe: 0, pidiendo: false }

/** El último parte, y si el último intento falló. `ahora` es el reloj de verdad. */
export function useTiempo(listo: boolean): { parte: Parte | null; fallo: boolean } {
  const { ajustes, tienda } = useApp()
  const texto = ajustes.get(CLAVE_PARTE)
  const parte = useMemo(() => leerParte(texto), [texto])
  const [fallo, setFallo] = useState(false)
  const ciudad = useCiudad()
  const elegida = ajustes.get(CLAVE_CIUDAD)
  useEffect(() => {
    if (!listo) return
    const mirar = async () => {
      if (document.hidden || !tocaPedir(parte, new Date())) return
      const cual = `${ciudad.latitud},${ciudad.longitud}`
      if (ultima.ciudad === cual && (ultima.pidiendo || Date.now() < ultima.noAntesDe)) return
      const esta = { ciudad: cual, noAntesDe: Date.now() + CADA, pidiendo: true }
      ultima = esta
      try {
        const r = await fetch(direccion(ciudad), { signal: AbortSignal.timeout(10_000), credentials: 'omit', referrerPolicy: 'no-referrer' })
        const nuevo = r.ok ? interpretar(await r.json(), new Date(), ciudad) : null
        // Si mientras llegaba se cambió de ciudad, este tiempo ya no es el suyo.
        const estado = tienda.leer()
        if (estado.clase !== 'lista' || estado.ajustes.get(CLAVE_CIUDAD) !== elegida) return
        setFallo(!nuevo)
        if (nuevo) tienda.ajustar(CLAVE_PARTE, escribirParte(nuevo))
      } catch (e) {
        if ((e as Error).name !== 'TimeoutError') esta.noAntesDe = Date.now() + SIN_RED
        setFallo(true)
      } finally {
        esta.pidiendo = false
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
  }, [listo, parte, tienda, elegida, ciudad])
  return { parte, fallo }
}
