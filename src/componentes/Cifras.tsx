import type { CSSProperties } from 'react'
import { useEstilo } from '../tema/estilo'

/** Números grandes en píxel propio, 5×7: se distinguen de un vistazo y escalan por enteros. */
export const CIFRAS: Record<string, string> = {
  '0': '.###. ##.## ##.## ##.## ##.## ##.## .###.',
  '1': '..##. .###. ..##. ..##. ..##. ..##. .####',
  '2': '####. ...## ...## .###. ##... ##... #####',
  '3': '####. ...## ...## .###. ...## ...## ####.',
  '4': '##.## ##.## ##.## ##### ...## ...## ...##',
  '5': '##### ##... ####. ...## ...## ##.## .###.',
  '6': '.###. ##... ##... ####. ##.## ##.## .###.',
  '7': '##### ...## ...## ..##. ..##. .##.. .##..',
  '8': '.###. ##.## ##.## .###. ##.## ##.## .###.',
  '9': '.###. ##.## ##.## .#### ...## ...## .###.',
  ':': '.. ## ## .. ## ## ..',
  ',': '.. .. .. .. .. ## #.',
  '.': '. . . . . . #',
  '-': '.... .... .... #### .... .... ....',
  '€': '..###. .##..# ####.. .##... ####.. .##..# ..###.',
  ' ': '.. .. .. .. .. .. ..',
}

interface Props {
  texto: string
  /** Píxeles de pantalla por píxel de la cifra. */
  escala: number
}

/** En los estilos sin píxeles, el mismo número en la fuente del título y con la misma altura. */
export function Cifras({ texto, escala }: Props) {
  const estilo = useEstilo()
  if (estilo !== 'pixel') return <span className="cifras" style={{ '--alto-cifra': `${7 * escala}px` } as CSSProperties}>{texto}</span>
  return <DePixel texto={texto} escala={escala} />
}

function DePixel({ texto, escala }: Props) {
  let x = 0
  let trazo = ''
  for (const letra of texto) {
    const filas = CIFRAS[letra]?.split(' ')
    if (!filas) continue
    filas.forEach((fila, y) => {
      for (const m of fila.matchAll(/#+/g)) trazo += `M${x + m.index} ${y}h${m[0].length}v1h-${m[0].length}z`
    })
    x += filas[0]!.length + 1
  }
  const ancho = Math.max(1, x - 1)
  return (
    <svg role="img" aria-label={texto} viewBox={`0 0 ${ancho} 7`} width={ancho * escala} height={7 * escala} shapeRendering="crispEdges">
      <path d={trazo} fill="currentColor" />
    </svg>
  )
}
