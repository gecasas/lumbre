import { useEffect, useState } from 'react'
import { Copias } from '../ajustes/Copias'
import { useAccion } from '../componentes/useAccion'
import type { Apertura, Copia } from '../datos/datos'
import type { Tienda } from '../estado/tienda'
import { Fuego } from '../fuego/Fuego'
import { tx } from '../idioma'

/** Ocupa el sitio de toda la app: mientras los datos no estén bien, no hay nada que se pueda tocar. */
export function Problema({ apertura, tienda }: { apertura: Extract<Apertura, { clase: 'problema' }>; tienda: Tienda }) {
  const { titulo, texto } = tx.problema.clases[apertura.problema]
  const [seguro, setSeguro] = useState(false)
  const { ocupado, error, ejecutar } = useAccion()
  const [segunda, setSegunda] = useState<Copia[]>([])
  // Es justo para esto: el disco de siempre puede haber fallado.
  useEffect(() => void tienda.copias.listarSegunda().then(setSegunda).catch(() => undefined), [tienda])
  return (
    <main className="contenido contenido-estrecho">
      <Fuego nivel={3} modo="apagado" />
      <h1>{titulo}</h1>
      <p>{texto}</p>
      <p className="suave">{apertura.detalle}</p>
      {(apertura.problema === 'otra_abierta' || apertura.problema === 'sin_mudar') && (
        <p className="linea"><button className="boton boton-principal" disabled={ocupado} onClick={() => void ejecutar(() => tienda.hacer((d) => d.reintentar()))}>{apertura.problema === 'otra_abierta' ? tx.problema.yaCerrada : tx.problema.otraVez}</button></p>
      )}
      {apertura.problema !== 'en_uso' && apertura.problema !== 'otra_abierta' && (
        <>
          <h2 className="subtitulo">{tx.comun.recuperar}</h2>
          <Copias tienda={tienda} copias={apertura.copias} segunda={segunda} alAcabar={() => undefined} />
          <h2 className="subtitulo">{tx.bienvenida.deCero}</h2>
          {seguro ? (
            <div className="franja" role="alertdialog" aria-label={tx.comun.confirmar}>
              <p><strong>{tx.problema.sinDatos}</strong><span className="suave">{tx.problema.seAparta}</span></p>
              <span className="franja-botones">
                <button className="boton boton-peligro" disabled={ocupado} onClick={() => void ejecutar(() => tienda.hacer((d) => d.empezarDeCero()))}>{tx.bienvenida.deCero}</button>
                <button className="boton" autoFocus onClick={() => setSeguro(false)}>{tx.comun.cancelar}</button>
              </span>
            </div>
          ) : (
            <button className="boton boton-suave" onClick={() => setSeguro(true)}>{tx.problema.deCero}</button>
          )}
          {error && <p role="alert" className="error">{error}</p>}
        </>
      )}
    </main>
  )
}
