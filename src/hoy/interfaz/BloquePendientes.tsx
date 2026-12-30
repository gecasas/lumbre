import { useMemo, useState } from 'react'
import { Plegable } from '../../componentes/Plegable'
import { Casilla } from '../../componentes/Casilla'
import { Tachable } from '../../componentes/Tachable'
import { useAccion } from '../../componentes/useAccion'
import { eventoDeLinea, eventoDePendiente } from '../../calendario/agenda'
import { useApp } from '../../estado/contexto'
import { Icono } from '../../navegacion/Icono'
import type { Fecha } from '../../reloj/fechas'
import { cuando, cuandoEnFrase } from '../../reloj/textos'
import { leerLinea, ordenar, paraEditarLinea } from '../pendientes'
import type { Pendiente } from '../tipos'
import { tx } from '../../idioma'

/** Lo que lleva día es del calendario: quita el pendiente y crea el evento a la vez, y se puede deshacer. */
function usePasarACalendario() {
  const { tienda, hoy, avisar } = useApp()
  return async (antes: Pendiente, despues: Pendiente) => {
    const evento = eventoDePendiente(despues)!
    const id = await tienda.hacer((d) => d.pasarACalendario(antes.id, evento))
    avisar({ texto: tx.pendientes.enCalendario(evento.titulo, cuandoEnFrase(evento.fecha, evento.hora, hoy)), deshacer: () => tienda.hacer((d) => d.volverAPendiente(id, antes)) })
  }
}

/** Lo deja la migración 5, una sola vez, con cuántas ha movido. */
const AVISO = 'aviso.calendario'

export function BloquePendientes() {
  const { tienda, pendientes, ajustes, hoy, abrir, avisar, irASeccion } = useApp()
  const [texto, setTexto] = useState('')
  const [verHechas, setVerHechas] = useState(false)
  const { ocupado, error, ejecutar } = useAccion()
  const lista = useMemo(() => ordenar(pendientes, hoy), [pendientes, hoy])
  const hechas = useMemo(() => pendientes.filter((p) => p.hecho !== null && p.hecho !== hoy).sort((a, b) => (a.hecho! < b.hecho! ? 1 : -1)), [pendientes, hoy])
  const movidas = Number(ajustes.get(AVISO) ?? 0)
  const leida = texto.trim() ? leerLinea(texto, hoy) : null
  return (
    <section className="bloque" aria-labelledby="t-pendientes">
      <header className="bloque-titulo">
        <h2 id="t-pendientes">{tx.bloques.pendientes}</h2>
        <span className="bloque-acciones">
          {hechas.length > 0 && <button className="boton boton-suave" aria-pressed={verHechas} onClick={() => setVerHechas(!verHechas)}>{verHechas ? tx.pendientes.ocultarHechas : tx.pendientes.verHechas}</button>}
          <button className="boton boton-suave" onClick={() => abrir({ cual: 'vaciar' })}>{tx.pendientes.vaciar}</button>
        </span>
      </header>
      {movidas > 0 && (
        <div className="franja">
          <p><strong>{tx.pendientes.movidas(movidas)}</strong></p>
          <span className="franja-botones">
            <button className="boton" onClick={() => { tienda.ajustar(AVISO, null); irASeccion('calendario') }}>{tx.pendientes.verCalendario}</button>
            <button className="boton boton-suave" onClick={() => tienda.ajustar(AVISO, null)}>{tx.comun.entendido}</button>
          </span>
        </div>
      )}
      <form
        className="campo pendiente-nuevo"
        onSubmit={(e) => {
          e.preventDefault()
          if (!leida) return
          void ejecutar(async () => {
            if (leida.fecha) {
              const evento = { ...eventoDeLinea(texto, hoy, hoy), tarea: 'pendiente' as const }
              const id = await tienda.hacer((d) => d.guardarEvento({ ...evento, id: null }))
              avisar({ texto: tx.pendientes.enCalendario(evento.titulo, cuandoEnFrase(evento.fecha, evento.hora, hoy)), deshacer: () => tienda.hacer((d) => d.borrarEvento(id)) })
            } else await tienda.hacer((d) => d.guardarPendientes([{ ...leida, id: null }]))
            setTexto('')
          })
        }}
      >
        <input value={texto} maxLength={300} aria-label={tx.pendientes.algo} placeholder={tx.pendientes.algoSinPrisa} onChange={(e) => setTexto(e.target.value)} />
        <button className="boton" disabled={!leida || ocupado}><Icono id="mas" />{tx.comun.anadir}</button>
        <small aria-live="polite">{leida?.fecha ? <>{tx.pendientes.ira(leida.texto)} <strong>{cuando(leida.fecha, leida.hora, hoy)}</strong></> : tx.pendientes.pista}</small>
        {error && <span role="alert" className="error">{error}</span>}
      </form>
      {lista.length > 0 && <ul className="pendientes">{lista.map((p) => <FilaPendiente key={p.id} pendiente={p} hoy={hoy} />)}</ul>}
      {verHechas && hechas.length > 0 && (
        <Plegable>
          <h3 className="subtitulo">{tx.pendientes.hechasAntes}</h3>
          <ul className="pendientes">{hechas.slice(0, 30).map((p) => <FilaPendiente key={p.id} pendiente={p} hoy={hoy} />)}</ul>
        </Plegable>
      )}
    </section>
  )
}

function FilaPendiente({ pendiente: p, hoy }: { pendiente: Pendiente; hoy: Fecha }) {
  const { tienda } = useApp()
  const pasar = usePasarACalendario()
  const [borrador, setBorrador] = useState<string | null>(null)
  const { ocupado, error, ejecutar } = useAccion()
  // El campo se cierra cuando ya está guardado: si falla, lo escrito sigue ahí.
  const cambiar = (despues: Pendiente) => void ejecutar(async () => {
    if (despues.fecha && despues.hecho === null) await pasar(p, despues)
    else tienda.cambiarPendiente(despues)
    setBorrador(null)
  })
  const hecho = p.hecho !== null
  if (borrador !== null)
    return (
      <li>
        <form
          className="campo pendiente-editar"
          onSubmit={(e) => {
            e.preventDefault()
            if (borrador.trim() && borrador !== paraEditarLinea(p)) cambiar({ ...p, ...leerLinea(borrador, hoy), hecho: p.hecho })
            else setBorrador(null)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setBorrador(null)
          }}
        >
          <input autoFocus value={borrador} maxLength={300} aria-label={tx.comun.editar} onChange={(e) => setBorrador(e.target.value)} />
          <button className="boton" disabled={ocupado}>{tx.comun.guardar}</button>
          <button type="button" className="boton boton-suave" disabled={ocupado} onClick={() => void ejecutar(() => tienda.hacer((d) => d.borrarPendiente(p.id)))}>{tx.comun.borrar}</button>
          {error && <span role="alert" className="error">{error}</span>}
        </form>
      </li>
    )
  return (
    <li>
      <button className="fila-marca" aria-pressed={hecho} onClick={() => cambiar({ ...p, hecho: hecho ? null : hoy })}>
        <Casilla chica hecho={hecho} />
        <Tachable hecho={hecho}>
          {p.texto}
          {p.fecha && <strong className={p.fecha < hoy && !hecho ? 'pendiente-fecha error' : 'pendiente-fecha'}>{cuando(p.fecha, p.hora, hoy)}</strong>}
        </Tachable>
      </button>
      <button className="boton-icono boton-discreto" aria-label={tx.comun.editarEste(p.texto)} onClick={() => setBorrador(paraEditarLinea(p))}><Icono id="editar" /></button>
      {error && <span role="alert" className="error">{error}</span>}
    </li>
  )
}
