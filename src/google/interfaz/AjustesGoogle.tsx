import type { CSSProperties } from 'react'
import { Marca } from '../../calendario/interfaz/clases'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { colorCss } from '../../habitos/colores'
import { Icono } from '../../navegacion/Icono'
import { diaYMes } from '../../reloj/textos'
import { pideEnlace, textoEstado } from '../textos'
import { tx } from '../../idioma'

/** Lo único de Google que se ve sin haber conectado nada. */
export function AjustesGoogle() {
  const { tienda, calendarios, ocultos, google, cartero, abrir } = useApp()
  const { ocupado, error, ejecutar } = useAccion()
  const ahora = new Date()
  return (
    <>
      <h2 className="subtitulo">Google Calendar</h2>
      <p className="suave">{tx.google.ajustes.que}</p>
      {calendarios.length > 0 && (
        <ul className="lista lista-google">
          {calendarios.map((c) => {
            const estado = google.estados.get(c.id)
            return (
              <li key={c.id} style={{ '--color': colorCss(c.color) } as CSSProperties}>
                <Marca clase="google" />
                <span><strong>{c.nombre}</strong><small className={pideEnlace(estado?.fallo ?? null) ? 'error' : 'suave'}>{c.visible ? textoEstado(estado, ahora) : tx.google.ajustes.noSeVe}</small></span>
                {c.visible && pideEnlace(estado?.fallo ?? null) && <button className="boton boton-suave" onClick={() => abrir({ cual: 'conectar-google', id: c.id })}>{tx.google.ponerOtro}</button>}
                <label className="casilla-texto">
                  <input type="checkbox" checked={c.visible} aria-label={tx.google.ajustes.seVeEste(c.nombre)} disabled={ocupado} onChange={(e) => { const visible = e.target.checked; void ejecutar(() => tienda.hacer((d) => d.editarGoogle({ ...c, visible }))) }} />
                  <span>{tx.google.ajustes.seVe}</span>
                </label>
                <button className="boton boton-suave" onClick={() => abrir({ cual: 'editar-google', id: c.id })}>{tx.comun.editar}</button>
              </li>
            )
          })}
        </ul>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      <p className="linea">
        <button className="boton" onClick={() => abrir({ cual: 'conectar-google' })}>{calendarios.length ? tx.google.ajustes.conectarOtro : tx.google.ajustes.conectarUno}</button>
        {calendarios.some((c) => c.visible) && <button className="boton" disabled={google.actualizando} onClick={() => void cartero.actualizar(true)}><Icono id="actualizar" />{google.actualizando ? tx.google.ajustes.actualizando : tx.google.ajustes.actualizar}</button>}
      </p>
      {ocultos.length > 0 && (
        <>
          <h3 className="subtitulo-menor">{tx.google.ajustes.ocultos}</h3>
          <ul className="lista">
            {ocultos.map((o) => (
              <li key={o.id}>
                <span><strong>{o.titulo}</strong> <span className="suave">{calendarios.find((c) => c.id === o.calendarioId)?.nombre}, {o.ocurrencia === null ? tx.google.ajustes.siempre : tx.google.ajustes.soloEl(diaYMes(o.fecha))}</span></span>
                <button className="boton boton-suave" disabled={ocupado} onClick={() => void ejecutar(() => tienda.hacer((d) => d.recuperarGoogle(o.id)))}>{tx.comun.recuperar}</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
