import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { movimientoReducido } from './movimiento'
import { renglones, tiempos } from './renglones'

/** El visto de la casilla, columna a columna y en el orden en que se dibuja con un lápiz. */
const COLUMNAS: readonly (readonly [x: number, y: number, alto: number])[] = [[1, 5, 3], [2, 6, 3], [3, 7, 3], [4, 8, 2], [5, 7, 3], [6, 6, 3], [7, 5, 3], [8, 4, 3], [9, 3, 3], [10, 2, 3]]

export function CasillaDibujada({ hecho }: { hecho: boolean }) {
  return (
    <span className="casilla casilla-chica casilla-dibujada" data-hecho={hecho}>
      <svg className="icono" viewBox="0 0 12 12" width="24" height="24" shapeRendering="crispEdges" aria-hidden="true">
        {COLUMNAS.map(([x, y, alto], i) => <rect key={x} x={x} y={y} width={1} height={alto} style={{ '--i': i } as CSSProperties} />)}
      </svg>
    </span>
  )
}

/**
 * Tacha su texto poco a poco, renglón a renglón, y al desmarcar lo destacha al revés. Quieto usa el tachado normal,
 * que se adapta solo al cambiar el ancho. Un clic a medias da la vuelta desde donde vaya.
 */
export function Tachable({ hecho, children }: { hecho: boolean; children: ReactNode }) {
  const raiz = useRef<HTMLSpanElement>(null)
  const texto = useRef<HTMLSpanElement>(null)
  const antes = useRef(hecho)
  const marcha = useRef<Animation[]>([])

  useLayoutEffect(() => {
    if (antes.current === hecho) return
    antes.current = hecho
    if (marcha.current.length) return marcha.current.forEach((a) => a.reverse())
    if (movimientoReducido()) return
    const r = raiz.current!
    const zona = document.createRange()
    zona.selectNodeContents(texto.current!)
    const caja = r.getBoundingClientRect()
    const lineas = renglones([...zona.getClientRects()].map((c) => ({ x: c.left - caja.left, y: c.top - caja.top, ancho: c.width, alto: c.height })))
    const { tramos, total } = tiempos(lineas.map((l) => l.ancho))
    const rayas = lineas.map((l) => {
      const raya = document.createElement('i')
      raya.className = 'raya'
      raya.setAttribute('aria-hidden', 'true')
      Object.assign(raya.style, { left: `${l.x}px`, top: `${Math.round(l.y + l.alto * 0.56)}px`, width: `${l.ancho}px` })
      return raya
    })
    r.append(...rayas)
    r.dataset.rayando = 'true'
    marcha.current = rayas.map((raya, i) => {
      const { espera, dura } = tramos[i]!
      // Todas acaban a la vez, contando la espera: así dar la vuelta a medias las deja en su sitio.
      return raya.animate({ transform: ['scaleX(0)', 'scaleX(1)'] }, { delay: espera, duration: dura, endDelay: total - espera - dura, fill: 'both', easing: 'linear' })
    })
    if (!hecho) for (const a of marcha.current) a.reverse()
    const acabar = () => {
      marcha.current = []
      rayas.forEach((x) => x.remove())
      delete r.dataset.rayando
    }
    if (marcha.current[0]) marcha.current[0].onfinish = acabar
    else acabar()
  }, [hecho])

  return <span ref={raiz} className="tachable" data-hecho={hecho}><span ref={texto}>{children}</span></span>
}
