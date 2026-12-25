import type { CSSProperties } from 'react'
import { Icono } from '../navegacion/Icono'
import { useEstilo, type IdEstilo } from '../tema/estilo'
import { useCambio } from './cambio'

/** El visto de píxel, columna a columna y en el orden en que se dibuja con un lápiz. */
const COLUMNAS: readonly (readonly [x: number, y: number, alto: number])[] = [[1, 5, 3], [2, 6, 3], [3, 7, 3], [4, 8, 2], [5, 7, 3], [6, 6, 3], [7, 5, 3], [8, 4, 3], [9, 3, 3], [10, 2, 3]]

/** En los demás son dos trazos, y cada uno sale del final del anterior. En Editorial, dos pinceladas con su grueso. */
const PIERNAS: Record<Exclude<IdEstilo, 'pixel'>, readonly [corta: string, larga: string]> = {
  limpio: ['M6 12.6l4 4', 'M10 16.6l8.2-9'],
  editorial: ['M1.5 11.5c2.6 1.2 4.6 4 6.3 8.3l1.9-2C8 13.6 5.6 11 2.7 10.2z', 'M7.8 19.8C11.5 11.5 16.5 5 25 -1.5l.6.8C18.5 5.8 13.5 12.5 10 20.5z'],
  tactil: ['M6.5 12.6l3.6 3.6', 'M10.1 16.2l7.4-8.2'],
}

export function Visto() {
  const estilo = useEstilo()
  if (estilo === 'pixel')
    return (
      <svg className="icono visto" viewBox="0 0 12 12" width="24" height="24" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true">
        {COLUMNAS.map(([x, y, alto], i) => <rect key={x} x={x} y={y} width={1} height={alto} style={{ '--i': i } as CSSProperties} />)}
      </svg>
    )
  const [corta, larga] = PIERNAS[estilo]
  return (
    <svg className="icono visto" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path className="visto-corta" d={corta} />
      <path className="visto-larga" d={larga} />
    </svg>
  )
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
