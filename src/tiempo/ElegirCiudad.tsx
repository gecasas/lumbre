import { useState } from 'react'
import { Dialogo } from '../componentes/Dialogo'
import { useApp } from '../estado/contexto'
import { buscarCiudades, CLAVE_CIUDAD, escribirCiudad, type Ciudad } from './ciudad'
import { CLAVE_PARTE } from './parte'
import { useCiudad } from './useCiudad'
import { tx } from '../idioma'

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
      const signal = AbortSignal.timeout(10_000)
      const ciudades = await buscarCiudades(que, async (direccion) => {
        const r = await fetch(direccion, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
        return r.ok ? ((await r.json()) as unknown) : null
      })
      setBusqueda(ciudades ? { clase: 'hecha', que, ciudades } : { clase: 'fallo' })
    } catch {
      setBusqueda({ clase: 'fallo' })
    }
  }
  const elegir = (c: Ciudad) => {
    // Primero se tira el tiempo de la anterior: si se cortara aquí, faltaría un dato, pero no habría uno falso.
    tienda.ajustar(CLAVE_PARTE, null)
    tienda.ajustar(CLAVE_CIUDAD, escribirCiudad(c))
    avisar({ texto: tx.ciudad.puesta(c.nombre) })
    alCerrar()
  }

  return (
    <Dialogo titulo={tx.ajustes.tuCiudad} alCerrar={alCerrar}>
      <p className="suave">{tx.ciudad.ahora(actual.nombre)}</p>
      <form
        className="buscar-ciudad"
        onSubmit={(e) => {
          e.preventDefault()
          void buscar()
        }}
      >
        <label className="campo">
          {tx.ciudad.nombre}
          <input value={nombre} maxLength={60} autoComplete="off" onChange={(e) => setNombre(e.target.value)} />
        </label>
        <button className="boton boton-principal" disabled={que.length < 2 || busqueda.clase === 'buscando'}>{tx.comun.buscar}</button>
      </form>
      <div role="status">
        {busqueda.clase === 'buscando' && <p className="suave">{tx.ciudad.buscando}</p>}
        {busqueda.clase === 'hecha' && (busqueda.ciudades.length ? <p className="suave">{tx.ciudad.elige}</p> : <p>{tx.ciudad.noEncuentro(busqueda.que)}</p>)}
      </div>
      {busqueda.clase === 'fallo' && <p role="alert" className="error">{tx.ciudad.fallo(actual.nombre)}</p>}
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
