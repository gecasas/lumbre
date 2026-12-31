import { useEffect, useState } from 'react'
import { BotonCopiar } from '../componentes/abrirFuera'
import { Dialogo } from '../componentes/Dialogo'
import { useAccion } from '../componentes/useAccion'
import { TextoPermiso } from '../bienvenida/interfaz/Permiso'
import type { Lugar, Mudanza } from '../datos/datos'
import type { Tienda } from '../estado/tienda'
import { textoMudados } from '../google/textos'
import { tx } from '../idioma'
import { cuandoPermiso } from './textos'

/** Solo en la versión de la Microsoft Store: en las otras, `null`. */
export function useLugar(tienda: Tienda, listo = true): Lugar | null {
  const [lugar, setLugar] = useState<Lugar | null>(null)
  useEffect(() => {
    if (listo) void tienda.lugar.lugar().then(setLugar).catch(() => undefined)
  }, [tienda, listo])
  return lugar
}

/** Dónde están los datos, cómo abrir la carpeta y cómo borrarlos: desinstalar no lo hace. */
export function DondeEstan({ tienda, lugar: { ruta, permiso } }: { tienda: Tienda; lugar: Lugar }) {
  const { ocupado, error, ejecutar } = useAccion()
  const [leyendo, setLeyendo] = useState(false)
  return (
    <>
      <p>{tx.lugar.estanEn} <strong className="ruta">{ruta}</strong></p>
      <p className="linea"><button className="boton" disabled={ocupado} onClick={() => void ejecutar(() => tienda.lugar.abrirCarpeta())}>{tx.lugar.abrir}</button></p>
      {error && <p role="alert" className="error">{error} <BotonCopiar texto={ruta} rotulo={tx.lugar.copiarRuta} /></p>}
      <p className="suave">{tx.lugar.alDesinstalar}</p>
      <p className="suave">{tx.lugar.comoBorrar}</p>
      {permiso && (
        <>
          <p>{tx.permiso.aceptaste(cuandoPermiso(permiso.fecha), permiso.texto)}</p>
          <p className="linea"><button className="boton" onClick={() => setLeyendo(true)}>{tx.permiso.volverALeer}</button></p>
        </>
      )}
      {leyendo && <LeerPermiso tienda={tienda} ruta={ruta} alCerrar={() => setLeyendo(false)} />}
    </>
  )
}

/** Lo mismo que se aceptó, y cómo retirarlo. */
export function LeerPermiso({ tienda, ruta, alCerrar }: { tienda: Tienda; ruta: string; alCerrar: () => void }) {
  return (
    <Dialogo titulo={tx.permiso.loQueAceptaste} alCerrar={alCerrar}>
      <TextoPermiso tienda={tienda} />
      <p>{tx.permiso.retirarlo}</p>
      <p className="ruta suave">{ruta}</p>
      <footer className="dialogo-pie">
        <button className="boton boton-principal" data-foco onClick={alCerrar}>{tx.comun.entendido}</button>
      </footer>
    </Dialogo>
  )
}

/** Una vez, después de copiar los datos de la Lumbre de la web. */
export function AvisoMudanza({ mudanza, alCerrar }: { mudanza: Mudanza; alCerrar: () => void }) {
  const { segunda, calendarios } = mudanza
  return (
    <Dialogo titulo={tx.lugar.yaEstan} alCerrar={alCerrar}>
      <p>{tx.lugar.usaEsta}</p>
      <p>{tx.lugar.quitaLaOtra}</p>
      {(segunda || calendarios.length > 0) && (
        <>
          <p>{tx.lugar.falta}</p>
          <ul>
            {segunda && <li>{tx.lugar.otraSegunda} <span className="ruta suave">{segunda}</span></li>}
            {calendarios.length > 0 && <li>{textoMudados(calendarios)}</li>}
          </ul>
        </>
      )}
      <footer className="dialogo-pie">
        <button className="boton boton-principal" data-foco onClick={alCerrar}>{tx.lugar.entendido}</button>
      </footer>
    </Dialogo>
  )
}
