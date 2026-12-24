import { useSyncExternalStore } from 'react'
import { Icono } from '../navegacion/Icono'
import { CATALOGO } from './catalogo'
import { NOMBRE_TIEMPO, TIEMPOS } from './escena'
import { FuegosDePrueba } from '../fuego/FuegosDePrueba'
import { alForzar, forzar, hayForzado, lanzar, leerForzado, volverALaRealidad } from './forzado'

const texto = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** Todo lo que hace es de mentira y solo en el dibujo. La lista sale del catálogo: una sorpresa nueva aparece sola. */
export default function PanelSecreto({ ahora, alCerrar }: { ahora: Date; alCerrar: () => void }) {
  const f = useSyncExternalStore(alForzar, leerForzado)
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
  return (
    <aside className="secreto" aria-label="Panel del paisaje" onKeyDown={(e) => e.key === 'Escape' && alCerrar()}>
      <div className="secreto-titulo">
        <h2>Detrás del paisaje</h2>
        <button className="boton-icono boton-discreto" autoFocus aria-label="Cerrar" onClick={alCerrar}><Icono id="cerrar" /></button>
      </div>
      <label className="secreto-hora">
        <span>Hora del dibujo: <strong>{f.minutos === null ? 'la de verdad' : texto(f.minutos)}</strong></span>
        <input type="range" min={0} max={1435} step={5} value={f.minutos ?? ahora.getHours() * 60 + ahora.getMinutes()} onChange={(e) => forzar({ minutos: Number(e.target.value) })} />
      </label>
      <div className="secreto-grupo" role="group" aria-label="Tiempo">
        {TIEMPOS.map((t) => <button key={t} aria-pressed={f.tiempo === t} onClick={() => forzar({ tiempo: t })}>{NOMBRE_TIEMPO[t]}</button>)}
      </div>
      <div className="secreto-grupo" role="group" aria-label="Sorpresas">
        {CATALOGO.map((s) => <button key={s.id} aria-pressed={f.sorpresa?.id === s.id} onClick={() => lanzar(s.id)}>{s.nombre}</button>)}
      </div>
      <button className="boton boton-principal" disabled={!hayForzado(f)} onClick={volverALaRealidad}>Volver a la realidad</button>
      <FuegosDePrueba />
      {quieto && <p className="suave">Tu sistema pide menos movimiento: ni las sorpresas ni los fuegos se animan fuera de aquí.</p>}
    </aside>
  )
}
