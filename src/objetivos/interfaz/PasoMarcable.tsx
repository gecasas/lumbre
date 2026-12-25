import { useApp } from '../../estado/contexto'
import { Casilla } from '../../componentes/Casilla'
import { Tachable } from '../../componentes/Tachable'
import { marcarPaso } from '../celebrar'
import type { Paso } from '../tipos'

/** Un paso con su casilla. En Hoy, al marcarlo aparece el siguiente, así que ahí se ofrece deshacer. */
export function PasoMarcable({ paso: p, conAviso = false }: { paso: Paso; conAviso?: boolean }) {
  const { tienda, hoy, avisar } = useApp()
  const hecho = p.hecho !== null
  return (
    <button
      className="fila-marca" aria-pressed={hecho}
      onClick={() => {
        marcarPaso(tienda, p.id, hecho ? null : hoy)
        if (conAviso) avisar({ texto: `Hecho: ${p.texto}.`, deshacer: () => tienda.marcarPaso(p.id, null) })
      }}
    >
      <Casilla chica hecho={hecho} />
      <Tachable hecho={hecho}>{p.texto}</Tachable>
    </button>
  )
}
