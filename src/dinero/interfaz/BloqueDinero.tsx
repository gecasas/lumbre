import { useMemo } from 'react'
import { useApp } from '../../estado/contexto'
import { Icono } from '../../navegacion/Icono'
import type { Fecha } from '../../reloj/fechas'
import { mesYAno } from '../../reloj/textos'
import { balanceDe, evolucion, mesDe } from '../cuentas'
import { Balance } from './Balance'
import { Barras6 } from './Barras6'
import { MedidorLimite } from './Limite'
import { tx } from '../../idioma'

export function BloqueDinero({ dia }: { dia: Fecha }) {
  const { movimientos, abrir } = useApp()
  const mes = mesDe(dia)
  const balance = useMemo(() => balanceDe(movimientos, mes), [movimientos, mes])
  const meses = useMemo(() => evolucion(movimientos, mes), [movimientos, mes])
  return (
    <section className="bloque" aria-labelledby="t-dinero">
      <header className="bloque-titulo">
        <h2 id="t-dinero">{tx.secciones.dinero}</h2>
        <span className="suave titulo-fecha-suave">{mesYAno(`${mes}-01`)}</span>
        <span className="bloque-acciones"><button className="boton-icono" aria-label={tx.dinero.anadir} title={tx.dinero.anadir} onClick={() => abrir({ cual: 'movimiento', dia })}><Icono id="mas" /></button></span>
      </header>
      <div className="dinero-hoy">
        <div>
          <Balance ingresos={balance.ingresos} gastos={balance.gastos} total={balance.balance} escala={3} />
          <MedidorLimite balance={balance} />
        </div>
        <Barras6 meses={meses} alto={120} elegido={mes} />
      </div>
    </section>
  )
}
