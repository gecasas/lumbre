import { useMemo, useState } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { eventoDePendiente } from '../../calendario/agenda'
import { fechaLarga, plural } from '../../reloj/textos'
import { leerLista, problemaLista } from '../pendientes'

/** Lo escrito sobrevive a un Escape sin querer. Se olvida al guardar, al cancelar y al cerrar la app. */
let aMedias = ''

export function VaciarCabeza({ alCerrar }: { alCerrar: () => void }) {
  const { tienda, hoy, avisar } = useApp()
  const [texto, setTexto] = useState(aMedias)
  const { ocupado, error, ejecutar } = useAccion()
  const lista = useMemo(() => leerLista(texto, hoy), [texto, hoy])
  const problema = problemaLista(lista)
  const conFecha = lista.filter((p) => p.fecha)
  return (
    <Dialogo titulo="Vaciar cabeza" alCerrar={alCerrar}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!lista.length || problema) return
          void ejecutar(async () => {
            const eventos = conFecha.map((p) => eventoDePendiente({ ...p, id: 0 })!)
            await tienda.hacer((d) => d.guardarPendientes(lista.filter((p) => !p.fecha).map((p) => ({ ...p, id: null })), eventos))
            if (eventos.length) avisar({ texto: `${plural(eventos.length, 'cosa ha ido', 'cosas han ido')} al calendario.` })
            aMedias = ''
            alCerrar()
          })
        }}
      >
        <label className="campo">
          Escribe todo lo que tengas en la cabeza, una cosa por línea.
          <textarea autoFocus rows={9} value={texto} placeholder={'Pedir cita para el pelo\nDentista jue 16:30\nOrdenar el trastero'} onChange={(e) => { aMedias = e.target.value; setTexto(aMedias) }} />
        </label>
        {conFecha.length > 0 && (
          <div className="con-fecha">
            <p className="suave">Al calendario:</p>
            <ul>{conFecha.map((p, i) => <li key={i}><strong>{fechaLarga(p.fecha!)}{p.hora && `, ${p.hora}`}</strong> {p.texto}</li>)}</ul>
          </div>
        )}
        {(error ?? problema) && <p role="alert" className="error">{error ?? problema}</p>}
        <footer className="dialogo-pie">
          <button className="boton boton-principal" disabled={!lista.length || problema !== null || ocupado}>{lista.length ? `Guardar ${plural(lista.length, 'cosa', 'cosas')}` : 'Guardar'}</button>
          <button type="button" className="boton" onClick={() => { aMedias = ''; alCerrar() }}>Cancelar</button>
        </footer>
      </form>
    </Dialogo>
  )
}
