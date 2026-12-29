import { memo } from 'react'
import { useEstilo } from '../../tema/estilo'
import { DIBUJOS_LISTA, trazoDe } from '../dibujos'
import type { IconoLista } from '../tipos'

const pixeles = new Map<string, readonly [string, string]>()
function partes(id: IconoLista): readonly [string, string] {
  let p = pixeles.get(id)
  if (!p) pixeles.set(id, (p = [trazoDe(DIBUJOS_LISTA[id].pixeles, (c) => c === '#'), trazoDe(DIBUJOS_LISTA[id].pixeles, (c) => c === 'o')]))
  return p
}

/** El icono de una lista, del color que tenga `--color`. Uno de otra versión sale como papel. */
export const DibujoLista = memo(function DibujoLista({ icono }: { icono: string }) {
  const estilo = useEstilo()
  const id = (icono in DIBUJOS_LISTA ? icono : 'papel') as IconoLista
  if (estilo === 'pixel') {
    const [lleno, suave] = partes(id)
    return (
      <svg className="icono lista-dibujo" viewBox="0 0 12 12" width="24" height="24" shapeRendering="crispEdges" aria-hidden="true">
        <path className="trazo-a" d={lleno} />
        {suave && <path className="trazo-b" d={suave} />}
      </svg>
    )
  }
  const { a, b, l } = DIBUJOS_LISTA[id]
  return (
    <svg className="icono lista-dibujo" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path className="trazo-a" d={a} />
      {b && <path className="trazo-b" d={b} />}
      {l && <path className="trazo-l" d={l} />}
    </svg>
  )
})
