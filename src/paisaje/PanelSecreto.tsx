import { useRef, useSyncExternalStore } from 'react'
import { useDespedida } from '../componentes/movimiento'
import { Icono } from '../navegacion/Icono'
import { CATALOGO } from './catalogo'
import { NOMBRE_TIEMPO, TIEMPOS } from './escena'
import { ESTACIONES, NOMBRE_EPOCA } from './estacion'
import { NIVELES, NOMBRE_NIVEL } from './sorpresa'
import { FuegosDePrueba } from '../fuego/FuegosDePrueba'
import { alForzar, forzar, hayForzado, lanzar, leerForzado, volverALaRealidad } from './forzado'

const EPOCAS = [...ESTACIONES, 'navidad', 'feria'] as const
const texto = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** Todo lo que hace es de mentira y solo en el dibujo. La lista sale del catálogo: una sorpresa nueva aparece sola. */
export default function PanelSecreto({ ahora, alCerrar }: { ahora: Date; alCerrar: () => void }) {
  const f = useSyncExternalStore(alForzar, leerForzado)
  const caja = useRef<HTMLElement>(null)
  useDespedida(caja)
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
  return (
    <aside ref={caja} className="secreto" aria-label="Panel del paisaje" onKeyDown={(e) => e.key === 'Escape' && alCerrar()}>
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
      <div className="secreto-grupo" role="group" aria-label="Época del año">
        {EPOCAS.map((e) => <button key={e} aria-pressed={f.epoca === e} onClick={() => forzar({ epoca: e })}>{NOMBRE_EPOCA[e]}</button>)}
      </div>
      <label className="secreto-hora">
        <span>Temperatura: <strong>{f.grados === null ? 'la de verdad' : `${f.grados}°`}</strong></span>
        <input type="range" min={-10} max={45} step={1} value={f.grados ?? 20} onChange={(e) => forzar({ grados: Number(e.target.value) })} />
      </label>
      <button className="boton boton-principal" disabled={!hayForzado(f)} onClick={volverALaRealidad}>Volver a la realidad</button>
      {NIVELES.map((nivel) => (
        <section key={nivel} className="secreto-nivel">
          <h3>{NOMBRE_NIVEL[nivel]}</h3>
          <div className="secreto-grupo">
            {CATALOGO.filter((s) => s.nivel === nivel).flatMap((s) => (s.formas ?? [undefined]).map((forma, i) => {
              const cual = forma === undefined ? undefined : i
              return <button key={`${s.id}${i}`} aria-pressed={f.sorpresa?.id === s.id && f.sorpresa.forma === cual} onClick={() => lanzar(s.id, cual)}>{s.nombre}{forma && `: ${forma}`}</button>
            }))}
          </div>
        </section>
      ))}
      <FuegosDePrueba />
      {quieto && <p className="suave">Tu sistema pide menos movimiento: ni las sorpresas ni los fuegos se animan fuera de aquí.</p>}
    </aside>
  )
}
