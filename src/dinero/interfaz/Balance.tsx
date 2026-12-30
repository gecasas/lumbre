import { Cifras } from '../../componentes/Cifras'
import { mostrarEuros } from '../euros'
import { tx } from '../../idioma'

export function Balance({ ingresos, gastos, total, escala }: { ingresos: number; gastos: number; total: number; escala: number }) {
  return (
    <div className="balance">
      <p className="balance-total" ><span>{tx.dinero.balance}</span><Cifras texto={mostrarEuros(total).replace(/\s/g, ' ')} escala={escala} /></p>
      <dl>
        <div><dt><i className="ingresos" />{tx.dinero.ingresos}</dt><dd>{mostrarEuros(ingresos)}</dd></div>
        <div><dt><i className="gastos" />{tx.dinero.gastos}</dt><dd>{mostrarEuros(gastos)}</dd></div>
      </dl>
    </div>
  )
}
