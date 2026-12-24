import { useRef } from 'react'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { horaDelDibujo, leerForzado } from '../../paisaje/forzado'
import { malaga } from '../../paisaje/malaga'
import { Paisaje } from '../../paisaje/Paisaje'
import { CLAVE_CIUDAD, escribirCiudad } from '../../tiempo/ciudad'
import { CLAVE_PARTE } from '../../tiempo/parte'
import { useCiudad } from '../../tiempo/useCiudad'
import { CLAVE_BIENVENIDA, CON_AVISO, HECHA } from '../bienvenida'

/** Lo primero que ve quien abre Lumbre sin nada guardado. Sin menú: hasta responder no hay adónde ir. */
export function Bienvenida({ ahora }: { ahora: Date }) {
  const { tienda, ajustes, abrir } = useApp()
  const ciudad = useCiudad()
  const archivo = useRef<HTMLInputElement>(null)
  const { ocupado, error, ejecutar } = useAccion()
  const importar = (copia: File) =>
    ejecutar(() =>
      tienda.hacer(async (d) => {
        const elegida = ajustes.get(CLAVE_CIUDAD)
        await d.importar(await copia.text())
        // Una copia de antes de que hubiera ciudades no trae ninguna: vale la que se acaba de elegir aquí.
        const traida = await d.cargar()
        if (elegida && traida.clase === 'lista' && !traida.ajustes.has(CLAVE_CIUDAD)) {
          await d.ajustar(CLAVE_PARTE, null)
          await d.ajustar(CLAVE_CIUDAD, escribirCiudad(ciudad))
        }
        // La copia trae sus propios ajustes. Quien la tiene ya conoce la app: sin primeros pasos.
        await d.ajustar(CLAVE_BIENVENIDA, HECHA)
      }),
    )
  return (
    <>
      <header className="cabecera cabecera-bienvenida"><Paisaje escena={malaga} ahora={horaDelDibujo(ahora, leerForzado())} tiempo="despejado" lugar={ciudad} /></header>
      <main className="contenido bienvenida">
        <h1>Te damos la bienvenida a Lumbre</h1>
        <p>Lumbre te ayuda con tus hábitos: cada día que cumples, el fuego crece.</p>
        <ul>
          <li>
            <button className="boton boton-principal" autoFocus disabled={ocupado} onClick={() => abrir({ cual: 'plantilla' })}>Usar una plantilla</button>
            <span>Elige hábitos ya preparados y ajústalos a ti.</span>
          </li>
          <li>
            <button className="boton" disabled={ocupado} onClick={() => tienda.ajustar(CLAVE_BIENVENIDA, CON_AVISO)}>Empezar de cero</button>
            <span>Entras sin nada y creas los tuyos.</span>
          </li>
          <li>
            <button className="boton" disabled={ocupado} onClick={() => archivo.current?.click()}>Ya tengo una copia</button>
            <span>Abre el archivo que guardaste con «Exportar».</span>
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
          <span>Tu ciudad: <strong>{ciudad.nombre}</strong></span>
          <button className="boton boton-suave" onClick={() => abrir({ cual: 'ciudad' })}>Cambiar</button>
        </p>
        {error && <p role="alert" className="error">Ese archivo no sirve y no se ha guardado nada. Elige el que guardaste con «Exportar». <small>{error}</small></p>}
      </main>
    </>
  )
}
