import { useCambio } from '../../componentes/cambio'
import { useEstilo } from '../../tema/estilo'
import { CORAZONES } from '../dibujos'
import { tx } from '../../idioma'

export function Favorito({ puesto, nombre, alCambiar }: { puesto: boolean; nombre: string; alCambiar: (puesto: boolean) => void }) {
  const { lado, hueco, lleno } = CORAZONES[useEstilo() === 'pixel' ? 'pixel' : 'moderno']
  const cambio = useCambio(puesto) !== undefined
  return (
    <button type="button" className="favorito" aria-pressed={puesto} aria-label={tx.listas.favoritoDe(nombre)} title={puesto ? tx.listas.quitarFavorito : tx.listas.ponerFavorito} data-gesto={cambio ? (puesto ? 'si' : 'no') : undefined} onClick={() => alCambiar(!puesto)}>
      <svg className="icono" viewBox={`0 0 ${lado} ${lado}`} width="24" height="24" shapeRendering={lado === 12 ? 'crispEdges' : undefined} aria-hidden="true">
        <path className="corazon-hueco" d={hueco} />
        <path className="corazon-lleno" d={lleno} />
      </svg>
    </button>
  )
}
