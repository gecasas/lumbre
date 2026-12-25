import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { useCiudad } from '../../tiempo/useCiudad'
import { CLAVE_CUMPLE, CLAVE_FIESTAS, leerCumple } from '../especiales'
import { sitioDe } from '../fiestas'
import { useVacaciones } from './FormularioVacaciones'
import { cumpleEscrito, periodoVacaciones } from './textos'

export function AjustesFechas() {
  const { tienda, ajustes, vacaciones, abrir } = useApp()
  const { andalucia, malaga } = sitioDe(useCiudad())
  const { borrar } = useVacaciones()
  const { ocupado, error, ejecutar } = useAccion()
  const cumple = leerCumple(ajustes.get(CLAVE_CUMPLE))
  return (
    <>
      <h2 className="subtitulo">Fechas especiales</h2>
      <p className="suave">Tienen su dibujo en el calendario y en el mes de hábitos. No cambian tus rachas.</p>
      <ul className="lista">
        <li>
          <span><strong>Tu cumpleaños</strong> <span className="suave">{cumple ? cumpleEscrito(cumple) : 'sin poner'}</span></span>
          <button className="boton boton-suave" onClick={() => abrir({ cual: 'cumple' })}>{cumple ? 'Cambiar' : 'Añadir'}</button>
          {cumple && <button className="boton boton-suave" onClick={() => tienda.ajustar(CLAVE_CUMPLE, null)}>Borrar</button>}
        </li>
        {vacaciones.map((v) => (
          <li key={v.id}>
            <span><strong>{v.nombre}</strong> <span className="suave">{periodoVacaciones(v)}</span></span>
            <button className="boton boton-suave" onClick={() => abrir({ cual: 'vacaciones', id: v.id })}>Editar</button>
            <button className="boton boton-suave" disabled={ocupado} onClick={() => void ejecutar(() => borrar(v))}>Borrar</button>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="error">{error}</p>}
      <p className="linea"><button className="boton" onClick={() => abrir({ cual: 'vacaciones' })}>Añadir vacaciones</button></p>
      <label className="casilla-texto fechas-fiestas">
        <input type="checkbox" checked={ajustes.get(CLAVE_FIESTAS) !== 'no'} onChange={(e) => tienda.ajustar(CLAVE_FIESTAS, e.target.checked ? null : 'no')} />
        <span>
          Enseñar las fiestas
          <small>{malaga ? 'Las nacionales, las de Andalucía y las de Málaga, por tu ciudad.' : andalucia ? 'Las nacionales y las de Andalucía, por tu ciudad.' : 'Las nacionales. Las de Andalucía salen si tu ciudad está allí.'} No dice qué días son laborables.</small>
        </span>
      </label>
    </>
  )
}
