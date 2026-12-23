import { useMemo, useState } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { fechaLarga, plural } from '../../reloj/textos'
import { leerLista } from '../pendientes'

export function VaciarCabeza({ alCerrar }: { alCerrar: () => void }) {
  const { tienda, hoy } = useApp()
  const [texto, setTexto] = useState('')
  const { ocupado, error, ejecutar } = useAccion()
  const lista = useMemo(() => leerLista(texto, hoy), [texto, hoy])
  const conFecha = lista.filter((p) => p.fecha)
  return (
    <Dialogo titulo="Vaciar cabeza" alCerrar={alCerrar}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!lista.length) return
          void ejecutar(async () => {
            await tienda.hacer((d) => d.guardarPendientes(lista.map((p) => ({ ...p, id: null }))))
            alCerrar()
          })
        }}
      >
        <label className="campo">
          Escribe todo lo que tengas en la cabeza, una cosa por línea.
          <textarea autoFocus rows={9} value={texto} placeholder={'Pedir cita para el pelo\nDentista jue 16:30\nOrdenar el trastero'} onChange={(e) => setTexto(e.target.value)} />
        </label>
        {conFecha.length > 0 && (
          <div className="con-fecha">
            <p className="suave">Con fecha:</p>
            <ul>{conFecha.map((p, i) => <li key={i}><strong>{fechaLarga(p.fecha!)}{p.hora && `, ${p.hora}`}</strong> {p.texto}</li>)}</ul>
          </div>
        )}
        {error && <p role="alert" className="error">{error}</p>}
        <footer className="dialogo-pie">
          <button className="boton boton-principal" disabled={!lista.length || ocupado}>{lista.length ? `Guardar ${plural(lista.length, 'cosa', 'cosas')}` : 'Guardar'}</button>
          <button type="button" className="boton" onClick={alCerrar}>Cancelar</button>
        </footer>
      </form>
    </Dialogo>
  )
}
