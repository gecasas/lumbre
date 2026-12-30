import { useState } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { ElegirColor } from '../../componentes/ElegirColor'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import type { CalendarioGoogle } from '../tipos'

export function EditarGoogle({ calendario, alCerrar }: { calendario: CalendarioGoogle; alCerrar: () => void }) {
  const { tienda, abrir, avisar } = useApp()
  const [nombre, setNombre] = useState(calendario.nombre)
  const [color, setColor] = useState(calendario.color)
  const [quitando, setQuitando] = useState(false)
  const { ocupado, error, ejecutar } = useAccion()
  const quitar = (aunqueQuede: boolean) => void ejecutar(async () => {
    await tienda.hacer((d) => d.quitarGoogle(calendario.id, aunqueQuede))
    alCerrar()
    avisar({ texto: aunqueQuede ? `${calendario.nombre}, quitado. Su enlace puede seguir en el llavero.` : `${calendario.nombre}, quitado. También su enlace y lo descargado.` })
  })
  return (
    <Dialogo titulo={calendario.nombre} alCerrar={alCerrar}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (nombre.trim()) void ejecutar(async () => { await tienda.hacer((d) => d.editarGoogle({ ...calendario, nombre: nombre.trim(), color })); alCerrar() })
        }}
      >
        <label className="campo">
          Nombre
          <input value={nombre} maxLength={60} onChange={(e) => setNombre(e.target.value)} />
        </label>
        <ElegirColor color={color} alCambiar={setColor} />
        <div className="campo">
          Enlace
          <p className="enlace-guardado"><span className="suave">Guardado en el llavero de tu sistema.</span><button type="button" className="boton boton-suave" onClick={() => abrir({ cual: 'conectar-google', id: calendario.id })}>Poner otro</button></p>
        </div>
        {quitando && (
          <div className="franja" role="alertdialog" aria-label="Confirmar">
            <p><strong>¿Quitar {calendario.nombre} de Lumbre?</strong><span className="suave">Se borran su enlace, lo descargado y lo que hayas ocultado. En Google no cambia nada.</span></p>
            <span className="franja-botones">
              <button type="button" className="boton boton-peligro" disabled={ocupado} onClick={() => quitar(false)}>Quitar</button>
              {error && <button type="button" className="boton boton-peligro" disabled={ocupado} onClick={() => quitar(true)}>Quitar y dejar el enlace en el llavero</button>}
              <button type="button" className="boton" onClick={() => setQuitando(false)}>No quitar</button>
            </span>
          </div>
        )}
        {error && <p role="alert" className="error">{error}</p>}
        <footer className="dialogo-pie">
          <button className="boton boton-principal" disabled={ocupado || !nombre.trim()}>Guardar</button>
          <button type="button" className="boton" onClick={alCerrar}>Cancelar</button>
          {!quitando && <button type="button" className="boton boton-suave" onClick={() => setQuitando(true)}>Quitar…</button>}
        </footer>
      </form>
    </Dialogo>
  )
}
