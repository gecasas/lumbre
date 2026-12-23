import { useState } from 'react'
import type { Tienda } from '../../estado/tienda'
import { sumarDias, type Fecha } from '../../reloj/fechas'
import { mostrar } from '../cantidades'
import { configVigente } from '../cambios'
import { UNO, type Habito } from '../tipos'
import { EntradaCantidad } from './EntradaCantidad'

interface Props {
  habitos: readonly Habito[]
  hoy: Fecha
  tienda: Tienda
}

export function FranjaAyer({ habitos, hoy, tienda }: Props) {
  return (
    <section className="franja" aria-label="Ayer te quedó sin marcar">
      <h3>Ayer te quedó sin marcar</h3>
      <ul>
        {habitos.map((h) => (
          <Pregunta key={h.id} habito={h} ayer={sumarDias(hoy, -1)} tienda={tienda} />
        ))}
      </ul>
    </section>
  )
}

function Pregunta({ habito: h, ayer, tienda }: { habito: Habito; ayer: Fecha; tienda: Tienda }) {
  const { meta } = configVigente(h, ayer)
  const [valor, setValor] = useState(meta)
  const contable = h.tipo !== 'si_no'
  return (
    <li>
      <span className="franja-nombre">{h.nombre}</span>
      {contable && (
        <>
          <EntradaCantidad etiqueta={`${h.nombre}, ayer`} valor={valor} paso={h.paso} alCambiar={setValor} />
          <span className="suave">de {mostrar(meta)} {h.unidad}</span>
        </>
      )}
      <span className="franja-botones">
        <button className="boton" disabled={contable && valor === 0} onClick={() => tienda.marcar(h.id, ayer, contable ? valor : UNO)}>Hecho</button>
        <button className="boton boton-suave" onClick={() => tienda.noHecho(h.id, ayer)}>No lo hice</button>
      </span>
    </li>
  )
}
