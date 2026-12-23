import { trazar } from '../../navegacion/trazar'
import type { ClaseEvento } from '../tipos'

/** Cada clase tiene color y también dibujo: no se distinguen solo por el color. 6×6 píxeles. */
export const CLASES: readonly { id: ClaseEvento; nombre: string; color: string; dibujo: string }[] = [
  { id: 'evento', nombre: 'Evento', color: 'cielo', dibujo: trazar(['######', '######', '######', '######', '######', '######']) },
  { id: 'examen', nombre: 'Examen', color: 'coral', dibujo: trazar(['..##..', '.####.', '######', '######', '.####.', '..##..']) },
  { id: 'entrega', nombre: 'Entrega', color: 'ambar', dibujo: trazar(['######', '######', '.####.', '.####.', '..##..', '..##..']) },
  { id: 'cita', nombre: 'Cita', color: 'menta', dibujo: trazar(['######', '##..##', '#....#', '#....#', '##..##', '######']) },
]
export const claseDe = (id: ClaseEvento) => CLASES.find((c) => c.id === id)!

export function Marca({ clase }: { clase: ClaseEvento }) {
  return (
    <svg className="marca-clase" viewBox="0 0 6 6" width="12" height="12" shapeRendering="crispEdges" aria-hidden="true">
      <path d={claseDe(clase).dibujo} fill="currentColor" />
    </svg>
  )
}
