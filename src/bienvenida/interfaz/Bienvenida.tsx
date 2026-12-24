import { useRef } from 'react'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { horaDelDibujo, leerForzado } from '../../paisaje/forzado'
import { malaga } from '../../paisaje/malaga'
import { Paisaje } from '../../paisaje/Paisaje'
import { CLAVE_BIENVENIDA, CON_AVISO, HECHA } from '../bienvenida'

/** Lo primero que ve quien abre Lumbre sin nada guardado. Sin menú: hasta responder no hay adónde ir. */
export function Bienvenida({ ahora }: { ahora: Date }) {
  const { tienda, abrir } = useApp()
  const archivo = useRef<HTMLInputElement>(null)
  const { ocupado, error, ejecutar } = useAccion()
  const importar = (copia: File) =>
    ejecutar(() =>
      tienda.hacer(async (d) => {
        await d.importar(await copia.text())
        // La copia trae sus propios ajustes. Quien la tiene ya conoce la app: sin primeros pasos.
        await d.ajustar(CLAVE_BIENVENIDA, HECHA)
      }),
    )
  return (
    <>
      <header className="cabecera cabecera-bienvenida"><Paisaje escena={malaga} ahora={horaDelDibujo(ahora, leerForzado())} tiempo="despejado" /></header>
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
        {error && <p role="alert" className="error">Ese archivo no sirve y no se ha guardado nada. Elige el que guardaste con «Exportar». <small>{error}</small></p>}
      </main>
    </>
  )
}
