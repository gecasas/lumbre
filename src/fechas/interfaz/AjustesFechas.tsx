import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { useCiudad } from '../../tiempo/useCiudad'
import { CLAVE_CUMPLE, CLAVE_FIESTAS, leerCumple } from '../especiales'
import { sitioDe } from '../fiestas'
import { useVacaciones } from './FormularioVacaciones'
import { cumpleEscrito, periodoVacaciones } from './textos'
import { tx } from '../../idioma'

export function AjustesFechas() {
  const { tienda, ajustes, vacaciones, abrir } = useApp()
  const { andalucia, malaga } = sitioDe(useCiudad())
  const { borrar } = useVacaciones()
  const { ocupado, error, ejecutar } = useAccion()
  const cumple = leerCumple(ajustes.get(CLAVE_CUMPLE))
  return (
    <>
      <h2 className="subtitulo">{tx.fechas.titulo}</h2>
      <p className="suave">{tx.fechas.ayuda}</p>
      <ul className="lista">
        <li>
          <span><strong>{tx.fechas.tuCumple}</strong> <span className="suave">{cumple ? cumpleEscrito(cumple) : tx.fechas.sinPoner}</span></span>
          <button className="boton boton-suave" onClick={() => abrir({ cual: 'cumple' })}>{cumple ? tx.comun.cambiar : tx.comun.anadir}</button>
          {cumple && <button className="boton boton-suave" onClick={() => tienda.ajustar(CLAVE_CUMPLE, null)}>{tx.comun.borrar}</button>}
        </li>
        {vacaciones.map((v) => (
          <li key={v.id}>
            <span><strong>{v.nombre}</strong> <span className="suave">{periodoVacaciones(v)}</span></span>
            <button className="boton boton-suave" onClick={() => abrir({ cual: 'vacaciones', id: v.id })}>{tx.comun.editar}</button>
            <button className="boton boton-suave" disabled={ocupado} onClick={() => void ejecutar(() => borrar(v))}>{tx.comun.borrar}</button>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="error">{error}</p>}
      <p className="linea"><button className="boton" onClick={() => abrir({ cual: 'vacaciones' })}>{tx.fechas.anadirVacaciones}</button></p>
      <label className="casilla-texto fechas-fiestas">
        <input type="checkbox" checked={ajustes.get(CLAVE_FIESTAS) !== 'no'} onChange={(e) => tienda.ajustar(CLAVE_FIESTAS, e.target.checked ? null : 'no')} />
        <span>
          {tx.fechas.ensenarFiestas}
          <small>{malaga ? tx.fechas.fiestasMalaga : andalucia ? tx.fechas.fiestasAndalucia : tx.fechas.fiestasNacionales} {tx.fechas.noLaborables}</small>
        </span>
      </label>
    </>
  )
}
