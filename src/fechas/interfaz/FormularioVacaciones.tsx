import { useState } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { problemaVacaciones, type Vacaciones } from '../especiales'
import { periodoVacaciones } from './textos'
import { tx } from '../../idioma'

/** Guardar y borrar, con la forma de deshacerlo. */
export function useVacaciones() {
  const { tienda, avisar } = useApp()
  return {
    guardar: async (v: Omit<Vacaciones, 'id'>, antes?: Vacaciones) => {
      const id = await tienda.hacer((d) => d.guardarVacaciones({ ...v, id: antes?.id ?? null }))
      avisar({
        texto: tx.fechas.vacacionesPuestas(v.nombre, periodoVacaciones(v)),
        deshacer: () => tienda.hacer<unknown>((d) => (antes ? d.guardarVacaciones(antes) : d.borrarVacaciones(id))),
      })
    },
    borrar: async (v: Vacaciones) => {
      await tienda.hacer((d) => d.borrarVacaciones(v.id))
      avisar({ texto: tx.fechas.vacacionesBorradas(v.nombre), deshacer: () => tienda.hacer((d) => d.guardarVacaciones({ ...v, id: null })) })
    },
  }
}

export function FormularioVacaciones({ vacaciones, alCerrar }: { vacaciones?: Vacaciones; alCerrar: () => void }) {
  const { hoy } = useApp()
  const { guardar, borrar } = useVacaciones()
  const [nombre, setNombre] = useState(vacaciones?.nombre ?? '')
  const [desde, setDesde] = useState(vacaciones?.desde ?? hoy)
  const [hasta, setHasta] = useState(vacaciones?.hasta ?? hoy)
  const { ocupado, error, ejecutar } = useAccion()
  const datos = { nombre: nombre.trim(), desde, hasta }
  const problema = problemaVacaciones(datos)
  return (
    <Dialogo titulo={vacaciones ? tx.fechas.editarVacaciones : tx.fechas.nuevasVacaciones} alCerrar={alCerrar}>
      <p className="suave">{tx.fechas.vacacionesAyuda}</p>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault()
          if (!problema) void ejecutar(async () => { await guardar(datos, vacaciones); alCerrar() })
        }}
      >
        <label className="campo campo-ancho">{tx.comun.nombre}<input value={nombre} maxLength={60} placeholder={tx.fechas.ejemploVacaciones} onChange={(e) => setNombre(e.target.value)} /></label>
        <label className="campo">
          {tx.fechas.primerDia}
          {/* Al moverlo más allá del final, el final va detrás. */}
          <input type="date" value={desde} onChange={(e) => { setDesde(e.target.value); if (e.target.value > hasta) setHasta(e.target.value) }} />
        </label>
        <label className="campo">{tx.fechas.ultimoDia}<input type="date" value={hasta} min={desde} onChange={(e) => setHasta(e.target.value)} /></label>
        {(error ?? (nombre ? problema : null)) && <p role="alert" className="error campo-ancho">{error ?? problema}</p>}
        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={ocupado || problema !== null}>{vacaciones ? tx.comun.guardar : tx.comun.anadir}</button>
          <button type="button" className="boton" onClick={alCerrar}>{tx.comun.cancelar}</button>
          {vacaciones && <span className="dialogo-aparte"><button type="button" className="boton boton-suave" disabled={ocupado} onClick={() => void ejecutar(async () => { await borrar(vacaciones); alCerrar() })}>{tx.comun.borrar}</button></span>}
        </footer>
      </form>
    </Dialogo>
  )
}
