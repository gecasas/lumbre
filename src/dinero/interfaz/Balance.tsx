import { Cifras } from '../../componentes/Cifras'
import { mostrarEuros } from '../euros'

export function Balance({ ingresos, gastos, total, escala }: { ingresos: number; gastos: number; total: number; escala: number }) {
  return (
    <div className="balance">
      <p className="balance-total" ><span>Balance del mes</span><Cifras texto={mostrarEuros(total).replace(/\s/g, ' ')} escala={escala} /></p>
      <dl>
        <div><dt><i className="ingresos" />Ingresos</dt><dd>{mostrarEuros(ingresos)}</dd></div>
        <div><dt><i className="gastos" />Gastos</dt><dd>{mostrarEuros(gastos)}</dd></div>
      </dl>
    </div>
  )
}
