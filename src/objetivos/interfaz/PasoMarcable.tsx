import { useApp } from '../../estado/contexto'
import { Icono } from '../../navegacion/Icono'
import type { Paso } from '../tipos'

/** Un paso con su casilla. En Hoy, al marcarlo aparece el siguiente, así que ahí se ofrece deshacer. */
export function PasoMarcable({ paso: p, conAviso = false }: { paso: Paso; conAviso?: boolean }) {
  const { tienda, hoy, avisar } = useApp()
  const hecho = p.hecho !== null
  return (
    <button
      className="fila-marca" aria-pressed={hecho}
      onClick={() => {
        tienda.marcarPaso(p.id, hecho ? null : hoy)
        if (conAviso) avisar({ texto: `Hecho: ${p.texto}.`, deshacer: () => tienda.marcarPaso(p.id, null) })
      }}
    >
      <span className="casilla casilla-chica" data-hecho={hecho}>{hecho && <Icono id="hecho" />}</span>
      <span className={hecho ? 'pendiente-hecho' : undefined}>{p.texto}</span>
    </button>
  )
}
