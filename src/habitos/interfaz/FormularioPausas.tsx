import { useState } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { Opciones } from '../../componentes/Opciones'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import type { MotivoPausa, Pausa } from '../tipos'
import { motivo, MOTIVOS, periodo } from './textosPausa'
import { tx } from '../../idioma'

export function FormularioPausas({ alCerrar }: { alCerrar: () => void }) {
  const { tienda, pausas, hoy } = useApp()
  const [id, setId] = useState<number | null>(null)
  const [desde, setDesde] = useState(hoy)
  const [hasta, setHasta] = useState(hoy)
  const [abierta, setAbierta] = useState(false)
  const [porque, setPorque] = useState<MotivoPausa>('vacaciones')
  const [nota, setNota] = useState('')
  const { ocupado, error, ejecutar } = useAccion()

  const problema =
    !desde || desde < '1900-01-01' ? tx.pausas.problema.desde
    : !abierta && !hasta ? tx.pausas.problema.hasta
    : !abierta && hasta < desde ? tx.pausas.problema.alReves
    : null

  const editar = (p: Pausa | null) => {
    setId(p?.id ?? null)
    setDesde(p?.desde ?? hoy)
    setHasta(p?.hasta ?? p?.desde ?? hoy)
    setAbierta(p?.hasta === null)
    setPorque(p?.motivo ?? 'vacaciones')
    setNota(p?.nota ?? '')
  }

  return (
    <Dialogo titulo={tx.pausas.titulo} alCerrar={alCerrar}>
      <p className="suave">{tx.pausas.para}</p>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault()
          if (problema) return
          void ejecutar(async () => {
            await tienda.hacer((d) => d.cambiarPausas({ guardar: [{ id, desde, hasta: abierta ? null : hasta, motivo: porque, nota: nota.trim() }] }))
            alCerrar()
          })
        }}
      >
        <label className="campo">{tx.comun.desde}<input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} /></label>
        <label className="campo">{tx.comun.hasta}<input type="date" value={abierta ? '' : hasta} min={desde} disabled={abierta} onChange={(e) => setHasta(e.target.value)} /></label>
        <label className="casilla-texto campo-ancho">
          <input type="checkbox" checked={abierta} onChange={(e) => setAbierta(e.target.checked)} />
          <span>{tx.pausas.sinFin}</span>
        </label>
        <div className="campo campo-ancho">
          {tx.pausas.motivo}
          <Opciones nombre="motivo" etiqueta={tx.pausas.motivo} valor={porque} alCambiar={setPorque} opciones={MOTIVOS.map((m) => [m, tx.pausas.motivos[m]] as const)} />
        </div>
        <label className="campo campo-ancho">{tx.comun.nota}<input value={nota} maxLength={200} onChange={(e) => setNota(e.target.value)} /></label>
        {(error ?? problema) && <p role="alert" className="error campo-ancho">{error ?? problema}</p>}
        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={ocupado || problema !== null}>{id === null ? tx.pausas.pausar : tx.comun.guardar}</button>
          <button type="button" className="boton" onClick={id === null ? alCerrar : () => editar(null)}>{tx.comun.cancelar}</button>
        </footer>
      </form>
      {pausas.length > 0 && (
        <>
          <h3 className="subtitulo">{tx.pausas.guardadas}</h3>
          <ul className="lista">
            {[...pausas].reverse().map((p) => (
              <li key={p.id} data-actual={p.id === id}>
                <span><strong>{motivo(p)}</strong> <span className="suave">{periodo(p)}</span></span>
                <button className="boton boton-suave" onClick={() => editar(p)}>{tx.comun.editar}</button>
                <button className="boton boton-suave" disabled={ocupado} onClick={() => void ejecutar(() => tienda.hacer((d) => d.cambiarPausas({ borrar: [p.id] })))}>{tx.comun.quitar}</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Dialogo>
  )
}
