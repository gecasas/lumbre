import { useState } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { useApp } from '../../estado/contexto'
import type { Fecha } from '../../reloj/fechas'
import { fechaLarga } from '../../reloj/textos'
import { mostrar } from '../cantidades'
import { configVigente } from '../cambios'
import type { Habito } from '../tipos'
import { EntradaCantidad } from './EntradaCantidad'
import { tx } from '../../idioma'

/** Poner el valor de un contador o una cantidad desde la semana. */
export function FormularioValor({ habito, dia, alCerrar }: { habito: Habito; dia: Fecha; alCerrar: () => void }) {
  const { tienda } = useApp()
  const [valor, setValor] = useState(habito.registros.get(dia) ?? 0)
  return (
    <Dialogo titulo={habito.nombre} alCerrar={alCerrar}>
      <p className="suave">{fechaLarga(dia)}</p>
      <div className="linea">
        <EntradaCantidad etiqueta={habito.nombre} valor={valor} paso={habito.paso} alCambiar={setValor} />
        <span className="suave">{tx.comun.de(`${mostrar(configVigente(habito, dia).meta)} ${habito.unidad}`)}</span>
      </div>
      <footer className="dialogo-pie">
        <button className="boton boton-principal" onClick={() => { tienda.marcar(habito.id, dia, valor); alCerrar() }}>{tx.comun.guardar}</button>
        <button className="boton" onClick={alCerrar}>{tx.comun.cancelar}</button>
      </footer>
    </Dialogo>
  )
}
