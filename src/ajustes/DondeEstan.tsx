import { useEffect, useState } from 'react'
import { BotonCopiar } from '../componentes/abrirFuera'
import { Dialogo } from '../componentes/Dialogo'
import { useAccion } from '../componentes/useAccion'
import type { Lugar, Mudanza } from '../datos/datos'
import type { Tienda } from '../estado/tienda'
import { textoMudados } from '../google/textos'
import { tx } from '../idioma'

/** Solo en la versión de la Microsoft Store: en las otras, `null`. */
export function useLugar(tienda: Tienda, listo = true): Lugar | null {
  const [lugar, setLugar] = useState<Lugar | null>(null)
  useEffect(() => {
    if (listo) void tienda.lugar.lugar().then(setLugar).catch(() => undefined)
  }, [tienda, listo])
  return lugar
}

/** Dónde están los datos, cómo abrir la carpeta y cómo borrarlos: desinstalar no lo hace. */
export function DondeEstan({ tienda, ruta }: { tienda: Tienda; ruta: string }) {
  const { ocupado, error, ejecutar } = useAccion()
  return (
    <>
      <p>{tx.lugar.estanEn} <strong className="ruta">{ruta}</strong></p>
      <p className="linea"><button className="boton" disabled={ocupado} onClick={() => void ejecutar(() => tienda.lugar.abrirCarpeta())}>{tx.lugar.abrir}</button></p>
      {error && <p role="alert" className="error">{error} <BotonCopiar texto={ruta} rotulo={tx.lugar.copiarRuta} /></p>}
      <p className="suave">{tx.lugar.alDesinstalar}</p>
      <p className="suave">{tx.lugar.comoBorrar}</p>
    </>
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
