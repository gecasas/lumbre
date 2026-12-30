import { useState } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { ElegirColor } from '../../componentes/ElegirColor'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import type { CalendarioGoogle } from '../tipos'
import { tx } from '../../idioma'

export function EditarGoogle({ calendario, alCerrar }: { calendario: CalendarioGoogle; alCerrar: () => void }) {
  const { tienda, abrir, avisar } = useApp()
  const [nombre, setNombre] = useState(calendario.nombre)
  const [color, setColor] = useState(calendario.color)
  const [quitando, setQuitando] = useState(false)
  const { ocupado, error, ejecutar } = useAccion()
  const quitar = (aunqueQuede: boolean) => void ejecutar(async () => {
    await tienda.hacer((d) => d.quitarGoogle(calendario.id, aunqueQuede))
    alCerrar()
    avisar({ texto: aunqueQuede ? tx.google.editar.quitadoSinEnlace(calendario.nombre) : tx.google.editar.quitado(calendario.nombre) })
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
          {tx.comun.nombre}
          <input value={nombre} maxLength={60} onChange={(e) => setNombre(e.target.value)} />
        </label>
        <ElegirColor color={color} alCambiar={setColor} />
        <div className="campo">
          {tx.google.editar.enlace}
          <p className="enlace-guardado"><span className="suave">{tx.google.editar.guardado}</span><button type="button" className="boton boton-suave" onClick={() => abrir({ cual: 'conectar-google', id: calendario.id })}>{tx.google.editar.ponerOtro}</button></p>
        </div>
        {quitando && (
          <div className="franja" role="alertdialog" aria-label={tx.comun.confirmar}>
            <p><strong>{tx.google.editar.pregunta(calendario.nombre)}</strong><span className="suave">{tx.google.editar.seBorran}</span></p>
            <span className="franja-botones">
              <button type="button" className="boton boton-peligro" disabled={ocupado} onClick={() => quitar(false)}>{tx.comun.quitar}</button>
              {error && <button type="button" className="boton boton-peligro" disabled={ocupado} onClick={() => quitar(true)}>{tx.google.editar.dejarEnlace}</button>}
              <button type="button" className="boton" onClick={() => setQuitando(false)}>{tx.google.editar.noQuitar}</button>
            </span>
          </div>
        )}
        {error && <p role="alert" className="error">{error}</p>}
        <footer className="dialogo-pie">
          <button className="boton boton-principal" disabled={ocupado || !nombre.trim()}>{tx.comun.guardar}</button>
          <button type="button" className="boton" onClick={alCerrar}>{tx.comun.cancelar}</button>
          {!quitando && <button type="button" className="boton boton-suave" onClick={() => setQuitando(true)}>{tx.google.editar.quitarPuntos}</button>}
        </footer>
      </form>
    </Dialogo>
  )
}
