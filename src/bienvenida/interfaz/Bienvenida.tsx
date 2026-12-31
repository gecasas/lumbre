import { useEffect, useRef } from 'react'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { CLAVE_CUMPLE, CLAVE_PREGUNTADO, leerCumple } from '../../fechas/especiales'
import { cumpleEscrito } from '../../fechas/interfaz/textos'
import { horaDelDibujo, leerForzado } from '../../paisaje/forzado'
import { malaga } from '../../paisaje/malaga'
import { Paisaje } from '../../paisaje/Paisaje'
import { CLAVE_CIUDAD, escribirCiudad } from '../../tiempo/ciudad'
import { CLAVE_PARTE } from '../../tiempo/parte'
import { useCiudad } from '../../tiempo/useCiudad'
import { CLAVE_BIENVENIDA, HECHA } from '../bienvenida'
import { idioma, tx } from '../../idioma'
import { CLAVE_IDIOMA, tocaElegirIdioma } from '../../idioma/elegir'
import { PrimerIdioma } from '../../idioma/interfaz/ElegirIdioma'

/** Lo primero que ve quien abre Lumbre sin nada guardado. Sin menú: hasta responder no hay adónde ir. */
export function Bienvenida({ ahora }: { ahora: Date }) {
  const app = useApp()
  const { tienda, ajustes, abrir, verTour } = app
  const ciudad = useCiudad()
  const cumple = leerCumple(ajustes.get(CLAVE_CUMPLE))
  // Aquí ya se le ofrece ponerlo: después no se le vuelve a preguntar.
  useEffect(() => { if (!ajustes.has(CLAVE_PREGUNTADO)) tienda.ajustar(CLAVE_PREGUNTADO, 'si') }, [tienda, ajustes])
  const archivo = useRef<HTMLInputElement>(null)
  const { ocupado, error, ejecutar } = useAccion()
  const importar = (copia: File) =>
    ejecutar(async () => {
      await tienda.hacer(async (d) => {
        const elegida = ajustes.get(CLAVE_CIUDAD)
        const enEste = idioma
        await d.importar(await copia.text())
        // Se acaba de elegir: manda sobre el de la copia.
        await d.ajustar(CLAVE_IDIOMA, enEste)
        // Una copia de antes de que hubiera ciudades no trae ninguna: vale la que se acaba de elegir aquí.
        const traida = await d.cargar()
        if (elegida && traida.clase === 'lista' && !traida.ajustes.has(CLAVE_CIUDAD)) {
          await d.ajustar(CLAVE_PARTE, null)
          await d.ajustar(CLAVE_CIUDAD, escribirCiudad(ciudad))
        }
        if (cumple && traida.clase === 'lista' && !traida.ajustes.has(CLAVE_CUMPLE)) await d.ajustar(CLAVE_CUMPLE, cumple)
        // La copia trae sus propios ajustes.
        await d.ajustar(CLAVE_PREGUNTADO, 'si')
        await d.ajustar(CLAVE_BIENVENIDA, HECHA)
      })
      verTour()
    })
  const cabecera = <header className="cabecera cabecera-bienvenida"><Paisaje escena={malaga} ahora={horaDelDibujo(ahora, leerForzado())} tiempo="despejado" lugar={ciudad} /></header>
  if (tocaElegirIdioma(app)) return <>{cabecera}<PrimerIdioma alElegir={(i) => tienda.ajustar(CLAVE_IDIOMA, i)} /></>
  return (
    <>
      {cabecera}
      <main className="contenido bienvenida">
        <h1>{tx.bienvenida.titulo}</h1>
        <p>{tx.bienvenida.lema}</p>
        <ul>
          <li>
            <button className="boton boton-principal" autoFocus disabled={ocupado} onClick={() => abrir({ cual: 'plantilla' })}>{tx.bienvenida.plantilla}</button>
            <span>{tx.bienvenida.plantillaAyuda}</span>
          </li>
          <li>
            <button className="boton" disabled={ocupado} onClick={() => { tienda.ajustar(CLAVE_BIENVENIDA, HECHA); verTour() }}>{tx.bienvenida.deCero}</button>
            <span>{tx.bienvenida.deCeroAyuda}</span>
          </li>
          <li>
            <button className="boton" disabled={ocupado} onClick={() => archivo.current?.click()}>{tx.bienvenida.copia}</button>
            <span>{tx.bienvenida.copiaAyuda}</span>
            <input
              ref={archivo}
              type="file"
              hidden
              accept=".json,application/json"
              onChange={(e) => {
                const copia = e.target.files?.[0]
                e.target.value = ''
                if (copia) void importar(copia)
              }}
            />
          </li>
        </ul>
        <p className="bienvenida-ciudad">
          <span>{tx.bienvenida.ciudad} <strong>{ciudad.nombre}</strong></span>
          <button className="boton boton-suave" onClick={() => abrir({ cual: 'ciudad' })}>{tx.comun.cambiar}</button>
        </p>
        <p className="bienvenida-ciudad">
          <span>{tx.bienvenida.cumple}{cumple && <>: <strong>{cumpleEscrito(cumple)}</strong></>}</span>
          <button className="boton boton-suave" onClick={() => abrir({ cual: 'cumple' })}>{cumple ? tx.comun.cambiar : tx.comun.anadir}</button>
        </p>
        {error && <p role="alert" className="error">{tx.bienvenida.archivoMalo} <small>{error}</small></p>}
      </main>
    </>
  )
}
