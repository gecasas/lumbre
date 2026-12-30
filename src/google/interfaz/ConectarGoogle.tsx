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
import { tx } from '../../idioma'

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
    avisar({ texto: calendario ? tx.google.conectar.cambiado(calendario.nombre) : tx.google.conectar.conectado(nombre.trim()) })
  }
  return (
    <Dialogo titulo={calendario ? tx.google.conectar.otroPara(calendario.nombre) : tx.google.conectar.titulo} alCerrar={alCerrar}>
      <form onSubmit={(e) => { e.preventDefault(); if (vale && !ocupado) void ejecutar(guardar) }}>
        <ol className="pasos-google">
          <li>
            <p>{tx.google.conectar.abre}</p>
            <button type="button" className="boton" data-foco onClick={() => abrirFuera(CONFIGURACION)}><Icono id="enlace" />{tx.google.conectar.abrir}</button>
            {abierto && <Abierto {...abierto} />}
          </li>
          <li><p>{tx.google.conectar.columna}</p></li>
          <li><p>{tx.google.conectar.baja} <strong>{tx.google.conectar.secreta}</strong>{tx.google.conectar.laPublica}</p></li>
          <li>
            <p>{tx.google.conectar.copiala}</p>
            <label className="campo">
              {tx.google.conectar.direccion}
              <input type="password" value={enlace} maxLength={2000} autoComplete="off" spellCheck={false} aria-invalid={problema !== null} aria-describedby="t-enlace" onChange={(e) => setEnlace(e.target.value)} />
            </label>
            <p id="t-enlace" aria-live="polite" className={problema ? 'error' : 'suave'}>{problema ?? (enlace.trim() ? tx.google.conectar.correcto : tx.google.conectar.empieza)}</p>
          </li>
        </ol>
        {!calendario && (
          <>
            <label className="campo">
              {tx.google.conectar.nombre}
              <input value={nombre} maxLength={60} placeholder={tx.google.conectar.ejemplo} onChange={(e) => setNombre(e.target.value)} />
            </label>
            <ElegirColor color={color} alCambiar={setColor} />
          </>
        )}
        <p className="suave">{tx.google.conectar.contrasena}</p>
        {error && <p role="alert" className="error">{error}</p>}
        <footer className="dialogo-pie">
          <button className="boton boton-principal" disabled={!vale || ocupado}>{ocupado ? tx.google.conectar.comprobando : calendario ? tx.google.conectar.cambiar : tx.google.conectar.conectar}</button>
          <button type="button" className="boton" onClick={alCerrar}>{tx.comun.cancelar}</button>
        </footer>
      </form>
    </Dialogo>
  )
}
