import { useState } from 'react'
import { Abierto, useAbrirFuera } from '../../componentes/abrirFuera'
import { Dialogo } from '../../componentes/Dialogo'
import { ElegirColor } from '../../componentes/ElegirColor'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { COLORES } from '../../habitos/colores'
import { Icono } from '../../navegacion/Icono'
import { problemaEnlace } from '../enlace'
import type { CalendarioGoogle } from '../tipos'

const CONFIGURACION = 'https://calendar.google.com/calendar/r/settings'

/** Añade un calendario o, si ya está, le cambia el enlace. Lo pegado va directo al llavero y no se guarda aquí. */
export function ConectarGoogle({ calendario, alCerrar }: { calendario?: CalendarioGoogle; alCerrar: () => void }) {
  const { tienda, cartero, calendarios, avisar } = useApp()
  const [enlace, setEnlace] = useState('')
  const [nombre, setNombre] = useState('')
  const [color, setColor] = useState<string>(() => COLORES.find((c) => c !== 'coral' && !calendarios.some((x) => x.color === c)) ?? 'cielo')
  const { ocupado, error, ejecutar } = useAccion()
  const [abierto, abrirFuera] = useAbrirFuera(tienda.abrirEnlace)
  const problema = enlace.trim() ? problemaEnlace(enlace) : null
  const vale = enlace.trim() !== '' && !problema && (calendario !== undefined || nombre.trim() !== '')
  const guardar = async () => {
    if (calendario) {
      await tienda.hacer((d) => d.cambiarEnlaceGoogle(calendario.id, enlace.trim()))
      await cartero.releer(calendario.id)
    } else await tienda.hacer((d) => d.conectarGoogle(enlace.trim(), nombre.trim(), color))
    alCerrar()
    avisar({ texto: calendario ? `${calendario.nombre} ya tiene su enlace nuevo.` : `${nombre.trim()} ya está en tu calendario.` })
  }
  return (
    <Dialogo titulo={calendario ? `Otro enlace para ${calendario.nombre}` : 'Conectar Google Calendar'} alCerrar={alCerrar}>
      <form onSubmit={(e) => { e.preventDefault(); if (vale && !ocupado) void ejecutar(guardar) }}>
        <ol className="pasos-google">
          <li>
            <p>Abre la configuración de Google Calendar en un ordenador. En el móvil no sale.</p>
            <button type="button" className="boton" data-foco onClick={() => abrirFuera(CONFIGURACION)}><Icono id="enlace" />Abrir la configuración</button>
            {abierto && <Abierto {...abierto} />}
          </li>
          <li><p>En la columna de la izquierda, debajo de «Configuración de mis calendarios», pulsa el que quieras ver.</p></li>
          <li><p>Baja hasta «Integrar el calendario» y busca <strong>«Dirección secreta en formato iCal»</strong>. La pública, que está más arriba, no sirve.</p></li>
          <li>
            <p>Cópiala con su botón y pégala aquí.</p>
            <label className="campo">
              Dirección secreta
              <input type="password" value={enlace} maxLength={2000} autoComplete="off" spellCheck={false} aria-invalid={problema !== null} aria-describedby="t-enlace" onChange={(e) => setEnlace(e.target.value)} />
            </label>
            <p id="t-enlace" aria-live="polite" className={problema ? 'error' : 'suave'}>{problema ?? (enlace.trim() ? 'Es del tipo correcto. Al conectar se comprueba con Google.' : 'Empieza por https://calendar.google.com/calendar/ical/')}</p>
          </li>
        </ol>
        {!calendario && (
          <>
            <label className="campo">
              Cómo quieres llamarlo
              <input value={nombre} maxLength={60} placeholder="Trabajo" onChange={(e) => setNombre(e.target.value)} />
            </label>
            <ElegirColor color={color} alCambiar={setColor} />
          </>
        )}
        <p className="suave">Quien tenga ese enlace puede leer el calendario entero, como si fuera una contraseña. Lumbre lo guarda solo en el llavero de tu sistema y no lo vuelve a enseñar. No puede cambiar nada en Google.</p>
        {error && <p role="alert" className="error">{error}</p>}
        <footer className="dialogo-pie">
          <button className="boton boton-principal" disabled={!vale || ocupado}>{ocupado ? 'Comprobando…' : calendario ? 'Cambiar el enlace' : 'Conectar'}</button>
          <button type="button" className="boton" onClick={alCerrar}>Cancelar</button>
        </footer>
      </form>
    </Dialogo>
  )
}
