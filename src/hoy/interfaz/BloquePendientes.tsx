import { useMemo, useState } from 'react'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { Icono } from '../../navegacion/Icono'
import type { Fecha } from '../../reloj/fechas'
import { diaCorto, relativo } from '../../reloj/textos'
import { leerLinea, ordenar, paraEditarLinea } from '../pendientes'
import type { Pendiente } from '../tipos'

const cuando = (p: Pick<Pendiente, 'fecha' | 'hora'>, hoy: Fecha): string => {
  const cerca = relativo(p.fecha!, hoy)
  return `${['Hoy', 'Mañana', 'Ayer'].includes(cerca) ? cerca : diaCorto(p.fecha!)}${p.hora ? `, ${p.hora}` : ''}`
}

export function BloquePendientes() {
  const { tienda, pendientes, hoy, abrir } = useApp()
  const [texto, setTexto] = useState('')
  const [verHechas, setVerHechas] = useState(false)
  const { ocupado, error, ejecutar } = useAccion()
  const lista = useMemo(() => ordenar(pendientes, hoy), [pendientes, hoy])
  const hechas = useMemo(() => pendientes.filter((p) => p.hecho !== null && p.hecho !== hoy).sort((a, b) => (a.hecho! < b.hecho! ? 1 : -1)), [pendientes, hoy])
  const leida = texto.trim() ? leerLinea(texto, hoy) : null
  return (
    <section className="bloque" aria-labelledby="t-pendientes">
      <header className="bloque-titulo">
        <h2 id="t-pendientes">Cuando pueda</h2>
        <span className="bloque-acciones">
          {hechas.length > 0 && <button className="boton boton-suave" aria-pressed={verHechas} onClick={() => setVerHechas(!verHechas)}>{verHechas ? 'Ocultar hechas' : 'Ver hechas'}</button>}
          <button className="boton boton-suave" onClick={() => abrir({ cual: 'vaciar' })}>Vaciar cabeza</button>
        </span>
      </header>
      <form
        className="campo pendiente-nuevo"
        onSubmit={(e) => {
          e.preventDefault()
          if (!leida) return
          void ejecutar(async () => {
            await tienda.hacer((d) => d.guardarPendientes([{ ...leida, id: null }]))
            setTexto('')
          })
        }}
      >
        <input value={texto} maxLength={300} aria-label="Algo que hacer" placeholder="Algo que hacer, sin prisa" onChange={(e) => setTexto(e.target.value)} />
        <button className="boton" disabled={!leida || ocupado}><Icono id="mas" />Añadir</button>
        <small aria-live="polite">{leida?.fecha ? <>«{leida.texto}», <strong>{cuando(leida, hoy)}</strong></> : 'Si escribes un día, como «dentista jue 16:30», se guarda con su fecha.'}</small>
        {error && <span role="alert" className="error">{error}</span>}
      </form>
      {lista.length > 0 && <ul className="pendientes">{lista.map((p) => <FilaPendiente key={p.id} pendiente={p} hoy={hoy} />)}</ul>}
      {verHechas && hechas.length > 0 && (
        <>
          <h3 className="subtitulo">Hechas antes de hoy</h3>
          <ul className="pendientes">{hechas.slice(0, 30).map((p) => <FilaPendiente key={p.id} pendiente={p} hoy={hoy} />)}</ul>
        </>
      )}
    </section>
  )
}

function FilaPendiente({ pendiente: p, hoy }: { pendiente: Pendiente; hoy: Fecha }) {
  const { tienda } = useApp()
  const [borrador, setBorrador] = useState<string | null>(null)
  const hecho = p.hecho !== null
  if (borrador !== null)
    return (
      <li>
        <form
          className="campo pendiente-editar"
          onSubmit={(e) => {
            e.preventDefault()
            if (borrador.trim()) tienda.cambiarPendiente({ ...p, ...leerLinea(borrador, hoy), hecho: p.hecho })
            setBorrador(null)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setBorrador(null)
          }}
        >
          <input autoFocus value={borrador} maxLength={300} aria-label="Editar" onChange={(e) => setBorrador(e.target.value)} />
          <button className="boton">Guardar</button>
          <button type="button" className="boton boton-suave" onClick={() => void tienda.hacer((d) => d.borrarPendiente(p.id)).catch(() => undefined)}>Borrar</button>
        </form>
      </li>
    )
  return (
    <li>
      <button className="fila-marca" aria-pressed={hecho} onClick={() => tienda.cambiarPendiente({ ...p, hecho: hecho ? null : hoy })}>
        <span className="casilla casilla-chica" data-hecho={hecho}>{hecho && <Icono id="hecho" />}</span>
        <span className={hecho ? 'pendiente-hecho' : undefined}>
          {p.texto}
          {p.fecha && <strong className={p.fecha < hoy && !hecho ? 'pendiente-fecha error' : 'pendiente-fecha'}>{cuando(p, hoy)}</strong>}
        </span>
      </button>
      <button className="boton-icono boton-discreto" aria-label={`Editar ${p.texto}`} onClick={() => setBorrador(paraEditarLinea(p))}><Icono id="editar" /></button>
    </li>
  )
}
