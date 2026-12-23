import { useState, type CSSProperties } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { Icono } from '../../navegacion/Icono'
import { mesYAno, plural } from '../../reloj/textos'
import { diasQueQuedan, limiteDe, mesDe, type Balance } from '../cuentas'
import { leerEuros, mostrarEuros, paraEditarEuros } from '../euros'

/** Cuánto se lleva gastado del límite de ese mes. Sin límite, nada. */
export function MedidorLimite({ balance }: { balance: Balance }) {
  const { limites, hoy } = useApp()
  const limite = limiteDe(limites, balance.mes)
  if (limite === null) return null
  const queda = limite - balance.gastos
  return (
    <div className="limite">
      <p>Gastado {mostrarEuros(balance.gastos)} de {mostrarEuros(limite)}</p>
      <span className="eje-barra" style={{ '--color': 'var(--h-coral)', '--lleno': Math.min(1, balance.gastos / limite) } as CSSProperties}><span /></span>
      {queda < 0
        ? <p className="fila-riesgo"><Icono id="aviso" />{balance.mes === mesDe(hoy) ? 'Te has pasado' : 'Te pasaste'} {mostrarEuros(-queda)}</p>
        : <p className="suave">{balance.mes === mesDe(hoy) ? `Te quedan ${mostrarEuros(queda)} para ${plural(diasQueQuedan(hoy), 'día', 'días')}` : `Sobraron ${mostrarEuros(queda)}`}</p>}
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
      texto: nuevo === null ? 'Límite quitado.' : `Límite de ${mostrarEuros(nuevo)} al mes.`,
      deshacer: () => tienda.hacer((d) => d.ponerLimite({ desde, centimos: actual })),
    })
    alCerrar()
  })
  return (
    <Dialogo titulo="Límite de gasto" alCerrar={alCerrar}>
      <form onSubmit={(e) => { e.preventDefault(); if (centimos) guardar(centimos) }}>
        <label className="campo">
          Euros al mes
          <input inputMode="decimal" value={texto} maxLength={16} placeholder="600" onChange={(e) => setTexto(e.target.value)} />
        </label>
        <p className="suave limite-nota">Vale desde {mesYAno(desde)} en adelante. Los meses anteriores no cambian.</p>
        {(error ?? (texto && !centimos)) && <p role="alert" className="error">{error ?? 'Escribe una cantidad, como 600 o 599,90.'}</p>}
        <footer className="dialogo-pie">
          <button className="boton boton-principal" disabled={!centimos || ocupado}>Guardar</button>
          <button type="button" className="boton" onClick={alCerrar}>Cancelar</button>
          {actual !== null && <span className="dialogo-aparte"><button type="button" className="boton boton-suave" disabled={ocupado} onClick={() => guardar(null)}>Quitar límite</button></span>}
        </footer>
      </form>
    </Dialogo>
  )
}
