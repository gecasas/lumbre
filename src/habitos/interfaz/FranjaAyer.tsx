import { useState } from 'react'
import type { Tienda } from '../../estado/tienda'
import { sumarDias, type Fecha } from '../../reloj/fechas'
import { mostrar } from '../cantidades'
import { configVigente } from '../cambios'
import { UNO, type Habito } from '../tipos'
import { EntradaCantidad } from './EntradaCantidad'
import { tx } from '../../idioma'

interface Props {
  habitos: readonly Habito[]
  hoy: Fecha
  tienda: Tienda
}

export function FranjaAyer({ habitos, hoy, tienda }: Props) {
  return (
    <section className="franja" aria-label={tx.habitos.ayerSinMarcar}>
      <h3>{tx.habitos.ayerSinMarcar}</h3>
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
          <EntradaCantidad etiqueta={tx.habitos.deAyer(h.nombre)} valor={valor} paso={h.paso} alCambiar={setValor} />
          <span className="suave">{tx.comun.de(`${mostrar(meta)} ${h.unidad}`)}</span>
        </>
      )}
      <span className="franja-botones">
        <button className="boton" disabled={contable && valor === 0} onClick={() => tienda.marcar(h.id, ayer, contable ? valor : UNO)}>{tx.comun.hecho}</button>
        <button className="boton boton-suave" onClick={() => tienda.noHecho(h.id, ayer)}>{tx.habitos.noLoHice}</button>
      </span>
    </li>
  )
}
