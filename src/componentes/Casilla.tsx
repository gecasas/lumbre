import type { CSSProperties } from 'react'
import { Icono } from '../navegacion/Icono'
import { useEstilo } from '../tema/estilo'
import { useCambio } from './cambio'

/** El visto de píxel, columna a columna y en el orden en que se dibuja con un lápiz. */
const COLUMNAS: readonly (readonly [x: number, y: number, alto: number])[] = [[1, 5, 3], [2, 6, 3], [3, 7, 3], [4, 8, 2], [5, 7, 3], [6, 6, 3], [7, 5, 3], [8, 4, 3], [9, 3, 3], [10, 2, 3]]

export function Visto() {
  const estilo = useEstilo()
  if (estilo === 'pixel')
    return (
      <svg className="icono visto" viewBox="0 0 12 12" width="24" height="24" shapeRendering="crispEdges" aria-hidden="true">
        {COLUMNAS.map(([x, y, alto], i) => <rect key={x} x={x} y={y} width={1} height={alto} style={{ '--i': i } as CSSProperties} />)}
      </svg>
    )
  return null
}

interface Props {
  hecho: boolean
  /** Solo en «dejar algo»: ese día se cayó. */
  caido?: boolean
  pausa?: boolean
  chica?: boolean
  /** De 0 a 1, en los que se cuentan. */
  lleno?: number
}

/**
 * La casilla de toda la app. Marcar y desmarcar son transiciones: si se pulsa a medias, dan la vuelta desde donde
 * vayan. El movimiento de cada estilo está en su CSS.
 */
export function Casilla({ hecho, caido = false, pausa = false, chica = false, lleno }: Props) {
  const ahora = hecho ? 'si' : caido ? 'cae' : 'no'
  const cambio = useCambio(ahora) !== undefined
  return (
    <span className={chica ? 'casilla casilla-chica' : 'casilla'} data-hecho={hecho} data-caido={caido || undefined} data-gesto={cambio ? ahora : undefined}>
      {lleno !== undefined && <span className="casilla-nivel" style={{ '--lleno': hecho ? 1 : lleno } as CSSProperties} />}
      <span className="casilla-cuerpo"><Visto /></span>
      {caido ? <Icono id="cerrar" /> : pausa ? <Icono id="pausa" /> : null}
    </span>
  )
}
