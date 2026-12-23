import { useEffect, useRef, useSyncExternalStore } from 'react'
import { alEscalar, leerFactor } from '../paisaje/escala'
import { alLatir } from '../paisaje/latido'
import { crearCapa } from '../paisaje/rejilla'
import { ALTO, ANCHO, CUADROS, dibujarFuego } from './dibujo'

/**
 * Los cuadros de cada fuego, uno al lado del otro. Se dibujan una vez y ya a su tamaño en pantalla:
 * WebKit difumina una capa ampliada aunque se le pida `pixelated`.
 */
const dibujadas = new Map<string, string>()
function tira(nivel: number, encendido: boolean, factor: number): string {
  const clave = `${nivel}${encendido ? 'e' : 'a'}${factor}`
  let url = dibujadas.get(clave)
  if (!url) {
    const cuadros = Array.from({ length: CUADROS }, (_, c) => dibujarFuego(nivel, encendido, c))
    url = crearCapa(ANCHO * CUADROS * factor, ALTO * factor, (px, py) => {
      const x = Math.floor(px / factor)
      const { rejilla, paleta } = cuadros[Math.floor(x / ANCHO)]!
      return paleta[rejilla.leer(x % ANCHO, Math.floor(py / factor))]!
    }).toDataURL()
    dibujadas.set(clave, url)
  }
  return url
}

interface Props {
  /** De 0 (sin racha) a 7. */
  nivel: number
  encendido: boolean
  /** Para que varios fuegos iguales no se muevan a la vez. */
  fase?: number
}

/**
 * La tira se desplaza detrás de una ventana de un cuadro. Así WebKit solo mueve una capa ya pintada:
 * con un lienzo por fuego, o cambiando el fondo, había que repintarlos y la CPU pasaba del 20 %.
 */
export function Fuego({ nivel, encendido, fase = 0 }: Props) {
  const cinta = useRef<HTMLSpanElement>(null)
  const factor = useSyncExternalStore(alEscalar, leerFactor)
  useEffect(() => {
    // Sin racha no hay nada que se mueva.
    if (!nivel) return
    return alLatir((tic) => {
      const cuadro = ((tic >> 1) + fase * 5) % CUADROS
      cinta.current!.style.transform = `translateX(${(-100 * cuadro) / CUADROS}%)`
    }, 2)
  }, [nivel, fase])
  return (
    <span className="fuego" aria-hidden="true">
      <span ref={cinta} style={{ width: `${CUADROS * 100}%`, backgroundImage: `url(${tira(nivel, encendido, factor)})` }} />
    </span>
  )
}
