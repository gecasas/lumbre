import { useState } from 'react'
import { Dialogo } from '../componentes/Dialogo'
import { useApp } from '../estado/contexto'
import { CLAVE_CIUDAD, direccionBusqueda, escribirCiudad, interpretarBusqueda, type Ciudad } from './ciudad'
import { CLAVE_PARTE } from './parte'
import { useCiudad } from './useCiudad'

type Busqueda = { clase: 'nada' | 'buscando' | 'fallo' } | { clase: 'hecha'; que: string; ciudades: Ciudad[] }

/** Solo se pregunta al pulsar «Buscar», no con cada letra: así no sale de aquí nada más que ese nombre. */
export function ElegirCiudad({ alCerrar }: { alCerrar: () => void }) {
  const { tienda, avisar } = useApp()
  const actual = useCiudad()
  const [nombre, setNombre] = useState('')
  const [busqueda, setBusqueda] = useState<Busqueda>({ clase: 'nada' })
  const que = nombre.trim()

  const buscar = async () => {
    if (que.length < 2 || busqueda.clase === 'buscando') return
    setBusqueda({ clase: 'buscando' })
    try {
      const r = await fetch(direccionBusqueda(que), { signal: AbortSignal.timeout(10_000), credentials: 'omit', referrerPolicy: 'no-referrer' })
      const ciudades = r.ok ? interpretarBusqueda(await r.json()) : null
      setBusqueda(ciudades ? { clase: 'hecha', que, ciudades } : { clase: 'fallo' })
    } catch {
      setBusqueda({ clase: 'fallo' })
    }
  }
  const elegir = (c: Ciudad) => {
    // Primero se tira el tiempo de la anterior: si se cortara aquí, faltaría un dato, pero no habría uno falso.
    tienda.ajustar(CLAVE_PARTE, null)
    tienda.ajustar(CLAVE_CIUDAD, escribirCiudad(c))
    avisar({ texto: `Tu ciudad es ${c.nombre}.` })
    alCerrar()
  }

  return (
    <Dialogo titulo="Tu ciudad" alCerrar={alCerrar}>
      <p className="suave">Ahora es {actual.nombre}. Sirve para el tiempo, el amanecer, la puesta y la luna.</p>
      <form
        className="buscar-ciudad"
        onSubmit={(e) => {
          e.preventDefault()
          void buscar()
        }}
      >
        <label className="campo">
          Nombre de la ciudad o el pueblo
          <input value={nombre} maxLength={60} autoComplete="off" onChange={(e) => setNombre(e.target.value)} />
        </label>
        <button className="boton boton-principal" disabled={que.length < 2 || busqueda.clase === 'buscando'}>Buscar</button>
      </form>
      <div role="status">
        {busqueda.clase === 'buscando' && <p className="suave">Buscando…</p>}
        {busqueda.clase === 'hecha' && (busqueda.ciudades.length ? <p className="suave">Elige la tuya:</p> : <p>No encuentro «{busqueda.que}». Mira si está bien escrito o prueba con una ciudad grande que esté cerca.</p>)}
      </div>
      {busqueda.clase === 'fallo' && <p role="alert" className="error">No se ha podido buscar. Mira si hay conexión a internet y prueba otra vez. Mientras tanto, sigue {actual.nombre}.</p>}
      {busqueda.clase === 'hecha' && busqueda.ciudades.length > 0 && (
        <ul className="ciudades">
          {busqueda.ciudades.map((c, i) => (
            <li key={i}><button type="button" onClick={() => elegir(c)}><strong>{c.nombre}</strong><span className="suave">{c.detalle}</span></button></li>
          ))}
        </ul>
      )}
    </Dialogo>
  )
}
