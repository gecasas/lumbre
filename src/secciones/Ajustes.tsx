import { useCallback, useEffect, useState } from 'react'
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
  return (
    <main className="contenido contenido-seccion contenido-estrecho">
      <h1>Ajustes</h1>
      <ElegirTema />
      <h2 className="subtitulo">Qué se ve en Hoy</h2>
      <div className="elegir-bloques">
        {BLOQUES.map(([id, nombre]) => (
          <label key={id} className="casilla-texto">
            <input type="checkbox" checked={visible(ajustes, claveBloque(id))} onChange={(e) => tienda.ajustar(claveBloque(id), e.target.checked ? null : 'no')} />
            <span>
              {nombre}
              {id === 'tarjetas' && <small>Si las ocultas, tus hábitos con tarjeta vuelven a la lista.</small>}
            </span>
          </label>
        ))}
      </div>
      <h2 className="subtitulo">Tu ciudad</h2>
      <p>{ciudad.nombre}<span className="suave">{ciudad.detalle && `, ${ciudad.detalle}`}</span></p>
      <p className="suave">De ella son el tiempo, la temperatura, el amanecer, la puesta y la luna. El dibujo es siempre Málaga, y la fecha y la hora, las de este ordenador.</p>
      <p className="linea"><button className="boton" onClick={() => abrir({ cual: 'ciudad' })}>Cambiar de ciudad</button></p>
      <AjustesFechas />
      <AjustesGoogle />
      <h2 className="subtitulo">Ayuda</h2>
      <p className="linea"><button className="boton" onClick={verTour}>Ver el tour otra vez</button></p>
      <h2 className="subtitulo">Tus datos</h2>
      {estado.clase === 'lista' && estado.avisoCopia && <p role="alert" className="error">La última copia automática ha fallado. {estado.avisoCopia}</p>}
      <p className="suave">Todo lo que apuntas se guarda solo en este ordenador, en una carpeta de tu usuario: no hay cuentas y nadie recibe lo que haces. Lumbre se conecta a Open-Meteo para saber el tiempo, y le envía el nombre de la ciudad que buscas o dónde está, más o menos. A Google, solo si conectas un calendario, y solo para leerlo.</p>
      <p className="suave">Cada día se guarda una copia y se conservan las 14 últimas. Para estar a salvo de una avería del disco, elige una segunda carpeta en otro sitio.</p>
      <CarpetasCopias alCopiar={releer} />
      <p className="linea">
        <button className="boton boton-principal" disabled={ocupado} onClick={() => void ejecutar(async () => setRuta(await tienda.hacer((d) => d.exportar())))}>Exportar en JSON</button>
      </p>
      {ruta && <p role="status">Guardado en <strong className="ruta">{ruta}</strong></p>}
      {error && <p role="alert" className="error">{error}</p>}
      <h2 className="subtitulo">Recuperar</h2>
      {/* El aviso, además, retira el «Deshacer» de lo anterior: tocaría datos que ya no son esos. */}
      <Copias tienda={tienda} copias={copias} segunda={segunda} alAcabar={() => { avisar({ texto: 'Datos sustituidos.' }); releer() }} />
      <p className="suave credito">El tiempo es de <EnlaceOpenMeteo />, con licencia CC BY 4.0; Lumbre calcula las medias de temperatura. Las ciudades se buscan también ahí, con datos de GeoNames (geonames.org), CC BY 4.0.</p>
    </main>
  )
}
