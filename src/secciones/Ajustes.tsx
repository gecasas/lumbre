import { useCallback, useEffect, useState } from 'react'
import { Copias } from '../ajustes/Copias'
import { useAccion } from '../componentes/useAccion'
import type { Copia } from '../datos/datos'
import { useApp } from '../estado/contexto'

export function Ajustes() {
  const { tienda } = useApp()
  const [copias, setCopias] = useState<Copia[]>([])
  const [ruta, setRuta] = useState<string | null>(null)
  const { ocupado, error, ejecutar } = useAccion()
  const releer = useCallback(() => void tienda.hacer((d) => d.listarCopias()).then(setCopias).catch(() => undefined), [tienda])
  useEffect(releer, [releer])
  const estado = tienda.leer()
  return (
    <main className="contenido contenido-seccion contenido-estrecho">
      <h1>Ajustes</h1>
      <h2 className="subtitulo">Tus datos</h2>
      {estado.clase === 'lista' && estado.avisoCopia && <p role="alert" className="error">La última copia automática ha fallado. {estado.avisoCopia}</p>}
      <p className="suave">Cada día se guarda una copia y se conservan las 14 últimas, en este mismo disco. Para estar a salvo de una avería, exporta de vez en cuando y guarda el archivo en otro sitio.</p>
      <p className="linea">
        <button className="boton boton-principal" disabled={ocupado} onClick={() => void ejecutar(async () => setRuta(await tienda.hacer((d) => d.exportar())))}>Exportar en JSON</button>
      </p>
      {ruta && <p role="status">Guardado en <strong className="ruta">{ruta}</strong></p>}
      {error && <p role="alert" className="error">{error}</p>}
      <h2 className="subtitulo">Recuperar</h2>
      <Copias tienda={tienda} copias={copias} alAcabar={releer} />
    </main>
  )
}
