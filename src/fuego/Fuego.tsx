import { useEffect, useRef, useSyncExternalStore, type CSSProperties } from 'react'
import type { ModoFuego } from '../habitos/ayer'
import { alEscalar, leerFactor } from '../paisaje/escala'
import { alLatirALaVista } from '../paisaje/latido'
import { aLienzo, crearCapa } from '../paisaje/rejilla'
import { ALTO, ANCHO, CUADROS, dibujarFuego } from './dibujo'

/**
 * Los cuadros de cada fuego, uno al lado del otro. Se dibujan una vez y ya a su tamaño en pantalla:
 * WebKit difumina una capa ampliada aunque se le pida `pixelated`.
 */
const dibujadas = new Map<string, string>()
function tira(nivel: number, modo: ModoFuego, factor: number): string {
  const clave = `${nivel}-${modo}-${factor}`
  let url = dibujadas.get(clave)
  if (!url) {
    const cuadros = Array.from({ length: CUADROS }, (_, c) => dibujarFuego(nivel, modo, c))
    const capa = crearCapa(ANCHO * CUADROS * factor, ALTO * factor, (px, py) => {
      const x = Math.floor(px / factor)
      const { rejilla, paleta } = cuadros[Math.floor(x / ANCHO)]!
      return paleta[rejilla.leer(x % ANCHO, Math.floor(py / factor))]!
    })
    url = aLienzo(capa).toDataURL()
    dibujadas.set(clave, url)
  }
  return url
}

interface Props {
  /** De 0 (sin racha) a 7. */
  nivel: number
  modo: ModoFuego
  /** Para que varios fuegos iguales no se muevan a la vez. */
  fase?: number
  /** Veces más grande de lo normal. */
  aumento?: number
  /** Hay una animación pintada encima: sigue en marcha, pero no se ve. */
  tapado?: boolean
}

/** Qué fotograma del bucle toca. */
export const cuadroDe = (tic: number, fase: number): number => ((tic >> 1) + fase * 5) % CUADROS

/**
 * La tira se desplaza detrás de una ventana de un cuadro. Así WebKit solo mueve una capa ya pintada:
 * con un lienzo por fuego, o cambiando el fondo, había que repintarlos y la CPU pasaba del 20 %.
 */
export function Fuego({ nivel, modo, fase = 0, aumento = 1, tapado = false }: Props) {
  const cinta = useRef<HTMLSpanElement>(null)
  const factor = useSyncExternalStore(alEscalar, leerFactor) * aumento
  useEffect(() => {
    // Sin racha no hay nada que se mueva, y en pausa se queda quieto.
    if (!nivel || modo === 'pausa') return void (cinta.current!.style.transform = '')
    return alLatirALaVista(cinta.current!.parentElement!, (tic) => {
      cinta.current!.style.transform = `translateX(${(-100 * cuadroDe(tic, fase)) / CUADROS}%)`
    }, 2)
  }, [nivel, modo, fase])
  return (
    <span className="fuego" aria-hidden="true" data-tapado={tapado || undefined} style={{ '--aumento': aumento } as CSSProperties}>
      <span ref={cinta} style={{ width: `${CUADROS * 100}%`, backgroundImage: `url(${tira(nivel, modo, factor)})` }} />
    </span>
  )
}
