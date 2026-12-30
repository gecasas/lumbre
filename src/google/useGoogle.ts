import { useEffect, useSyncExternalStore } from 'react'
import type { Contenido } from '../datos/datos'
import type { Fecha } from '../reloj/fechas'
import type { Google, VistaGoogle } from './estado'

/** Primero se puede usar Hoy; la red, después. */
const TRAS_ARRANCAR = 1500
const MINUTO = 60_000

/** Tiene al día los calendarios de Google mientras la app está a la vista. Sin ninguno, no hace nada. */
export function useGoogle(google: Google, { calendarios, ocultos }: Contenido, hoy: Fecha): VistaGoogle {
  const vista = useSyncExternalStore(google.suscribir, google.leer)
  useEffect(() => google.seguir(calendarios, ocultos, hoy), [google, calendarios, ocultos, hoy])
  const visibles = calendarios.filter((c) => c.visible).map((c) => c.clave).join()
  useEffect(() => {
    if (!visibles) return
    // Con la ventana escondida no se pide nada: al volver, si ya toca, enseguida.
    const mirar = () => { if (!document.hidden) void google.actualizar(false) }
    const alHaberRed = () => { google.hayRed(); mirar() }
    const primera = setTimeout(mirar, TRAS_ARRANCAR)
    const reloj = setInterval(mirar, MINUTO)
    document.addEventListener('visibilitychange', mirar)
    addEventListener('online', alHaberRed)
    return () => {
      clearTimeout(primera)
      clearInterval(reloj)
      document.removeEventListener('visibilitychange', mirar)
      removeEventListener('online', alHaberRed)
    }
  }, [google, visibles])
  return vista
}
