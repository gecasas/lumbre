import { useEstilo } from '../../tema/estilo'
import { trazar } from '../../navegacion/trazar'
import type { ClaseEvento } from '../tipos'

/** Cada clase tiene color y también dibujo: no se distinguen solo por el color. 6×6 píxeles. */
export const CLASES: readonly { id: ClaseEvento; nombre: string; color: string; dibujo: string }[] = [
  { id: 'evento', nombre: 'Evento', color: 'cielo', dibujo: trazar(['######', '######', '######', '######', '######', '######']) },
  { id: 'examen', nombre: 'Examen', color: 'coral', dibujo: trazar(['..##..', '.####.', '######', '######', '.####.', '..##..']) },
  { id: 'entrega', nombre: 'Entrega', color: 'ambar', dibujo: trazar(['######', '######', '.####.', '.####.', '..##..', '..##..']) },
  { id: 'cita', nombre: 'Cita', color: 'menta', dibujo: trazar(['######', '##..##', '#....#', '#....#', '##..##', '######']) },
]
/** Las mismas cuatro formas, sin escalones. */
const SUAVES: Record<ClaseEvento, string> = {
  evento: 'M3 1h6a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2z', examen: 'M6 0l6 6-6 6-6-6z', entrega: 'M.5 1.5h11L6 11.5z',
  cita: 'M6 .5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11zM6 3.3a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4z',
}
export const claseDe = (id: ClaseEvento) => CLASES.find((c) => c.id === id)!

export function Marca({ clase }: { clase: ClaseEvento }) {
  const estilo = useEstilo()
  if (estilo !== 'pixel') return <svg className="marca-clase" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d={SUAVES[clase]} fill="currentColor" fillRule="evenodd" /></svg>
  return (
    <svg className="marca-clase" viewBox="0 0 6 6" width="12" height="12" shapeRendering="crispEdges" aria-hidden="true">
      <path d={claseDe(clase).dibujo} fill="currentColor" />
    </svg>
  )
}
