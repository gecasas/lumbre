import { useCallback, useEffect, useState } from 'react'
import { DondeEstan, useLugar } from '../ajustes/DondeEstan'
import { Copias } from '../ajustes/Copias'
import { CarpetasCopias } from '../ajustes/SegundaCarpeta'
import { AjustesGoogle } from '../google/interfaz/AjustesGoogle'
import { useAccion } from '../componentes/useAccion'
import type { Copia } from '../datos/datos'
import { useApp } from '../estado/contexto'
import { EnlaceOpenMeteo } from '../tiempo/Fuente'
import { AjustesFechas } from '../fechas/interfaz/AjustesFechas'
import { ElegirTema } from '../tema/ElegirTema'
import { useCiudad } from '../tiempo/useCiudad'
import { BLOQUES, claveBloque, visible } from '../hoy/bloques'
import { tx } from '../idioma'
import { AjusteIdioma } from '../idioma/interfaz/ElegirIdioma'

export function Ajustes() {
  const { tienda, ajustes, abrir, avisar, verTour } = useApp()
  const ciudad = useCiudad()
  const [copias, setCopias] = useState<Copia[]>([])
  const [segunda, setSegunda] = useState<Copia[]>([])
  const [ruta, setRuta] = useState<string | null>(null)
  const { ocupado, error, ejecutar } = useAccion()
  const releer = useCallback(() => {
    void tienda.copias.listarCopias().then(setCopias).catch(() => undefined)
    void tienda.copias.listarSegunda().then(setSegunda).catch(() => undefined)
  }, [tienda])
  useEffect(releer, [releer])
  const estado = tienda.leer()
  const lugar = useLugar(tienda)
  return (
    <main className="contenido contenido-seccion contenido-estrecho">
      <h1>{tx.secciones.ajustes}</h1>
      <AjusteIdioma />
      <ElegirTema />
      <h2 className="subtitulo">{tx.ajustes.queSeVe}</h2>
      <div className="elegir-bloques">
        {BLOQUES.map((id) => (
          <label key={id} className="casilla-texto">
            <input type="checkbox" checked={visible(ajustes, claveBloque(id))} onChange={(e) => tienda.ajustar(claveBloque(id), e.target.checked ? null : 'no')} />
            <span>
              {tx.bloques[id]}
              {id === 'tarjetas' && <small>{tx.ajustes.siOcultas}</small>}
            </span>
          </label>
        ))}
      </div>
      <h2 className="subtitulo">{tx.ajustes.tuCiudad}</h2>
      <p>{ciudad.nombre}<span className="suave">{ciudad.detalle && `, ${ciudad.detalle}`}</span></p>
      <p className="suave">{tx.ajustes.deElla}</p>
      <p className="linea"><button className="boton" onClick={() => abrir({ cual: 'ciudad' })}>{tx.ajustes.cambiarCiudad}</button></p>
      <AjustesFechas />
      <AjustesGoogle />
      <h2 className="subtitulo">{tx.ajustes.ayuda}</h2>
      <p className="linea"><button className="boton" onClick={verTour}>{tx.ajustes.verTour}</button></p>
      <h2 className="subtitulo">{tx.ajustes.tusDatos}</h2>
      {estado.clase === 'lista' && estado.avisoCopia && <p role="alert" className="error">{tx.ajustes.copiaFallida} {estado.avisoCopia}</p>}
      <p className="suave">{tx.ajustes.dondeEstan}</p>
      {lugar && <DondeEstan tienda={tienda} ruta={lugar.ruta} />}
      <p className="suave">{tx.ajustes.cadaDia}</p>
      <CarpetasCopias alCopiar={releer} />
      <p className="linea">
        <button className="boton boton-principal" disabled={ocupado} onClick={() => void ejecutar(async () => setRuta(await tienda.hacer((d) => d.exportar())))}>{tx.ajustes.exportar}</button>
      </p>
      {ruta && <p role="status">{tx.ajustes.guardadoEn} <strong className="ruta">{ruta}</strong></p>}
      {error && <p role="alert" className="error">{error}</p>}
      <h2 className="subtitulo">{tx.ajustes.recuperar}</h2>
      {/* El aviso, además, retira el «Deshacer» de lo anterior: tocaría datos que ya no son esos. */}
      <Copias tienda={tienda} copias={copias} segunda={segunda} alAcabar={() => { avisar({ texto: tx.ajustes.sustituidos }); releer() }} />
      <p className="suave credito">{tx.ajustes.creditoAntes} <EnlaceOpenMeteo />{tx.ajustes.creditoDespues}</p>
    </main>
  )
}
