import { useState } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { Opciones } from '../../componentes/Opciones'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import type { MotivoPausa, Pausa } from '../tipos'
import { motivo, MOTIVOS, periodo } from './textosPausa'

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
    !desde || desde < '1900-01-01' ? 'Pon desde qué día.'
    : !abierta && !hasta ? 'Pon hasta qué día, o deja la pausa sin fecha de fin.'
    : !abierta && hasta < desde ? 'La pausa acaba antes de empezar.'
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
    <Dialogo titulo="Pausas" alCerrar={alCerrar}>
      <p className="suave">Para vacaciones, viajes o enfermedad, también en días que ya pasaron. Lo que no hagas no rompe la racha, y lo que hagas suma igual.</p>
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
        <label className="campo">Desde<input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} /></label>
        <label className="campo">Hasta<input type="date" value={abierta ? '' : hasta} min={desde} disabled={abierta} onChange={(e) => setHasta(e.target.value)} /></label>
        <label className="casilla-texto campo-ancho">
          <input type="checkbox" checked={abierta} onChange={(e) => setAbierta(e.target.checked)} />
          <span>Sin fecha de fin: la terminaré yo</span>
        </label>
        <div className="campo campo-ancho">
          Motivo
          <Opciones nombre="motivo" etiqueta="Motivo" valor={porque} alCambiar={setPorque} opciones={MOTIVOS} />
        </div>
        <label className="campo campo-ancho">Nota, si quieres<input value={nota} maxLength={200} onChange={(e) => setNota(e.target.value)} /></label>
        {(error ?? problema) && <p role="alert" className="error campo-ancho">{error ?? problema}</p>}
        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={ocupado || problema !== null}>{id === null ? 'Pausar' : 'Guardar'}</button>
          <button type="button" className="boton" onClick={id === null ? alCerrar : () => editar(null)}>Cancelar</button>
        </footer>
      </form>
      {pausas.length > 0 && (
        <>
          <h3 className="subtitulo">Guardadas</h3>
          <ul className="lista">
            {[...pausas].reverse().map((p) => (
              <li key={p.id} data-actual={p.id === id}>
                <span><strong>{motivo(p)}</strong> <span className="suave">{periodo(p)}</span></span>
                <button className="boton boton-suave" onClick={() => editar(p)}>Editar</button>
                <button className="boton boton-suave" disabled={ocupado} onClick={() => void ejecutar(() => tienda.hacer((d) => d.cambiarPausas({ borrar: [p.id] })))}>Quitar</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Dialogo>
  )
}
