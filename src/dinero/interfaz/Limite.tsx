import { useState, type CSSProperties } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { Icono } from '../../navegacion/Icono'
import { mesYAno } from '../../reloj/textos'
import { leerLimite, limiteDe, mesDe, type Balance } from '../cuentas'
import { leerEuros, mostrarEuros, paraEditarEuros } from '../euros'
import { tx } from '../../idioma'

/** Cuánto se lleva gastado del límite de ese mes. Sin límite, nada. */
export function MedidorLimite({ balance }: { balance: Balance }) {
  const { limites, hoy } = useApp()
  const limite = limiteDe(limites, balance.mes)
  if (limite === null) return null
  const queda = limite - balance.gastos
  return (
    <div className="limite">
      <p>{tx.dinero.gastado(mostrarEuros(balance.gastos), mostrarEuros(limite))}</p>
      <span className="eje-barra" style={{ '--color': 'var(--h-coral)', '--lleno': Math.min(1, balance.gastos / limite) } as CSSProperties}><span /></span>
      {queda < 0
        ? <p className="fila-riesgo"><Icono id="aviso" />{leerLimite(queda, balance.mes, hoy)}</p>
        : <p className="suave">{leerLimite(queda, balance.mes, hoy)}</p>}
    </div>
  )
}

export function FormularioLimite({ alCerrar }: { alCerrar: () => void }) {
  const { tienda, limites, hoy, avisar } = useApp()
  const desde = `${mesDe(hoy)}-01`
  const actual = limiteDe(limites, mesDe(hoy))
  const [texto, setTexto] = useState(actual === null ? '' : paraEditarEuros(actual))
  const { ocupado, error, ejecutar } = useAccion()
  const centimos = leerEuros(texto)
  const guardar = (nuevo: number | null) => void ejecutar(async () => {
    await tienda.hacer((d) => d.ponerLimite({ desde, centimos: nuevo }))
    avisar({
      texto: nuevo === null ? tx.dinero.limiteQuitado : tx.dinero.limitePuesto(mostrarEuros(nuevo)),
      deshacer: () => tienda.hacer((d) => d.ponerLimite({ desde, centimos: actual })),
    })
    alCerrar()
  })
  return (
    <Dialogo titulo={tx.dinero.limite} alCerrar={alCerrar}>
      <form onSubmit={(e) => { e.preventDefault(); if (centimos) guardar(centimos) }}>
        <label className="campo">
          {tx.dinero.eurosAlMes}
          <input inputMode="decimal" value={texto} maxLength={16} placeholder="600" onChange={(e) => setTexto(e.target.value)} />
        </label>
        <p className="suave limite-nota">{tx.dinero.valeDesde(mesYAno(desde))}</p>
        {(error ?? (texto && !centimos)) && <p role="alert" className="error">{error ?? tx.dinero.cantidadMala}</p>}
        <footer className="dialogo-pie">
          <button className="boton boton-principal" disabled={!centimos || ocupado}>{tx.comun.guardar}</button>
          <button type="button" className="boton" onClick={alCerrar}>{tx.comun.cancelar}</button>
          {actual !== null && <span className="dialogo-aparte"><button type="button" className="boton boton-suave" disabled={ocupado} onClick={() => guardar(null)}>{tx.dinero.quitarLimite}</button></span>}
        </footer>
      </form>
    </Dialogo>
  )
}
