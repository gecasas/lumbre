import { useRef, type ReactNode } from 'react'
import { useDespedida } from './movimiento'

/** Algo que se abre y se cierra con un botón: entra y se va con la animación común. */
export function Plegable({ children }: { children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null)
  useDespedida(caja)
  return <div ref={caja} className="plegable">{children}</div>
}
