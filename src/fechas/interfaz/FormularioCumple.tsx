import { useState } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { Opciones } from '../../componentes/Opciones'
import { useApp } from '../../estado/contexto'
import { mesCorto } from '../../reloj/textos'
import { CLAVE_CUMPLE, diasDelMes, escribirCumple, leerCumple } from '../especiales'

const MESES = Array.from({ length: 12 }, (_, i) => [i + 1, mesCorto(`2000-${String(i + 1).padStart(2, '0')}-01`)] as const)

/** `primeraVez`: la pregunta única a quien ya usaba Lumbre. Cerrar de cualquier forma cuenta como respuesta. */
export function FormularioCumple({ primeraVez = false, alCerrar }: { primeraVez?: boolean; alCerrar: () => void }) {
  const { tienda, ajustes } = useApp()
  const guardado = leerCumple(ajustes.get(CLAVE_CUMPLE))
  const [dia, setDia] = useState(guardado ? String(Number(guardado.slice(3))) : '')
  const [mes, setMes] = useState(guardado ? Number(guardado.slice(0, 2)) : 0)
  const n = /^\d{1,2}$/.test(dia.trim()) ? Number(dia) : 0
  const problema = n < 1 || n > 31 ? 'Escribe el día, del 1 al 31.' : mes === 0 ? 'Elige el mes.' : n > diasDelMes(mes) ? `Ese mes no tiene ${n} días.` : null
  return (
    <Dialogo titulo={primeraVez ? '¿Cuándo es tu cumpleaños?' : 'Tu cumpleaños'} alCerrar={alCerrar}>
      <p className="suave">
        {primeraVez && 'Ahora el calendario marca las fechas especiales. '}
        Si quieres, dilo y tendrá su propio dibujo. Solo el día y el mes, y se queda en este ordenador.{primeraVez && ' Puedes cambiarlo o borrarlo en Ajustes.'}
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
        <label className="campo campo-dia">Día<input value={dia} maxLength={2} inputMode="numeric" onChange={(e) => setDia(e.target.value)} /></label>
        <div className="campo campo-ancho meses">
          Mes
          <Opciones nombre="mes" etiqueta="Mes" valor={mes} opciones={MESES} alCambiar={setMes} />
        </div>
        {n === 29 && mes === 2 && <p className="suave campo-ancho">Los años sin 29 de febrero, se marca el 28.</p>}
        {(dia !== '' && mes !== 0) && problema && <p role="alert" className="error campo-ancho">{problema}</p>}
        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={problema !== null}>Guardar</button>
          <button type="button" className="boton" onClick={alCerrar}>{primeraVez ? 'Ahora no' : 'Cancelar'}</button>
          {guardado && <span className="dialogo-aparte"><button type="button" className="boton boton-suave" onClick={() => { tienda.ajustar(CLAVE_CUMPLE, null); alCerrar() }}>Borrar</button></span>}
        </footer>
      </form>
    </Dialogo>
  )
}
