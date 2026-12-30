import { useState } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { Opciones } from '../../componentes/Opciones'
import { useApp } from '../../estado/contexto'
import { mesCorto } from '../../reloj/textos'
import { CLAVE_CUMPLE, diasDelMes, escribirCumple, leerCumple } from '../especiales'
import { tx } from '../../idioma'

const meses = () => Array.from({ length: 12 }, (_, i) => [i + 1, mesCorto(`2000-${String(i + 1).padStart(2, '0')}-01`)] as const)

/** `primeraVez`: la pregunta única a quien ya usaba Lumbre. Cerrar de cualquier forma cuenta como respuesta. */
export function FormularioCumple({ primeraVez = false, alCerrar }: { primeraVez?: boolean; alCerrar: () => void }) {
  const { tienda, ajustes } = useApp()
  const guardado = leerCumple(ajustes.get(CLAVE_CUMPLE))
  const [dia, setDia] = useState(guardado ? String(Number(guardado.slice(3))) : '')
  const [mes, setMes] = useState(guardado ? Number(guardado.slice(0, 2)) : 0)
  const n = /^\d{1,2}$/.test(dia.trim()) ? Number(dia) : 0
  const problema = n < 1 || n > 31 ? tx.fechas.problema.dia : mes === 0 ? tx.fechas.problema.mes : n > diasDelMes(mes) ? tx.fechas.problema.sinDia(n) : null
  return (
    <Dialogo titulo={primeraVez ? tx.fechas.cuandoCumple : tx.fechas.tuCumple} alCerrar={alCerrar}>
      <p className="suave">
        {primeraVez && `${tx.fechas.cumpleNuevo} `}
        {tx.fechas.cumpleTexto}{primeraVez && ` ${tx.fechas.cumpleLuego}`}
      </p>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault()
          if (problema) return
          tienda.ajustar(CLAVE_CUMPLE, escribirCumple(n, mes))
          alCerrar()
        }}
      >
        <label className="campo campo-dia">{tx.comun.dia}<input value={dia} maxLength={2} inputMode="numeric" onChange={(e) => setDia(e.target.value)} /></label>
        <div className="campo campo-ancho meses">
          {tx.fechas.mes}
          <Opciones nombre="mes" etiqueta={tx.fechas.mes} valor={mes} opciones={meses()} alCambiar={setMes} />
        </div>
        {n === 29 && mes === 2 && <p className="suave campo-ancho">{tx.fechas.bisiesto}</p>}
        {(dia !== '' && mes !== 0) && problema && <p role="alert" className="error campo-ancho">{problema}</p>}
        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={problema !== null}>{tx.comun.guardar}</button>
          <button type="button" className="boton" onClick={alCerrar}>{primeraVez ? tx.comun.ahoraNo : tx.comun.cancelar}</button>
          {guardado && <span className="dialogo-aparte"><button type="button" className="boton boton-suave" onClick={() => { tienda.ajustar(CLAVE_CUMPLE, null); alCerrar() }}>{tx.comun.borrar}</button></span>}
        </footer>
      </form>
    </Dialogo>
  )
}
