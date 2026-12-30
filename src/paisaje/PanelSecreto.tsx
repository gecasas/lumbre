import { useRef, useState, useSyncExternalStore } from 'react'
import { Plegable } from '../componentes/Plegable'
import { useDespedida } from '../componentes/movimiento'
import { Icono } from '../navegacion/Icono'
import { buscarEventos, type Lanzable } from '../trofeos/buscar'
import { Trofeo } from '../trofeos/interfaz/Trofeo'
import { alProbar, LAS_CINCO, leerPruebas, muestraDe, pararPruebas, probar } from '../trofeos/probar'
import { RAREZAS, type Rareza } from '../trofeos/rareza'
import { TIEMPOS } from './escena'
import { ESTACIONES } from './estacion'
import { FuegosDePrueba } from '../fuego/FuegosDePrueba'
import { alForzar, forzar, hayForzado, lanzar, leerForzado, volverALaRealidad, type Forzado } from './forzado'
import { tx } from '../idioma'

const EPOCAS = [...ESTACIONES, 'navidad', 'feria'] as const
const texto = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** Enseña su aviso sin lanzar el evento. */
const VerAviso = ({ id, titulo, rareza }: { id: string; titulo: string; rareza: Rareza }) => (
  <button className="secreto-aviso" title={tx.secreto.verAviso} aria-label={tx.secreto.verAvisoDe(titulo)} onClick={() => probar(id)}><Trofeo rareza={rareza} lado={21} /></button>
)

function ProbarLogros() {
  return (
    <section className="secreto-logros" aria-label={tx.secreto.probar}>
      <h3>{tx.secreto.probar}</h3>
      <div className="secreto-grupo">
        {RAREZAS.map((r) => <button key={r} className="secreto-aviso" onClick={() => probar(muestraDe(r))}><Trofeo rareza={r} lado={21} />{tx.album.rarezas[r]}</button>)}
        <button onClick={() => probar(...LAS_CINCO)}>{tx.secreto.lasCinco}</button>
      </div>
      <p className="suave">{tx.secreto.sonMuestras}</p>
    </section>
  )
}

/** A la vista aunque se baje por la lista, mientras quede alguna muestra por salir. */
export function PararPruebas({ quedan, alParar }: { quedan: number; alParar: () => void }) {
  return (
    <div className="secreto-parar">
      <span>{tx.secreto.quedan(quedan)}</span>
      <button className="boton" onClick={alParar}>{tx.secreto.parar}</button>
    </div>
  )
}

type Pedida = Forzado['sorpresa']
function EventosDe({ rareza, eventos, buscando, pedida }: { rareza: Rareza; eventos: readonly Lanzable[]; buscando: boolean; pedida: Pedida }) {
  const [abierta, setAbierta] = useState(false)
  // Al buscar se abre lo que tenga algo.
  const seVe = buscando || abierta
  return (
    <section className="secreto-nivel">
      <h3>
        <button className="secreto-plegar" aria-expanded={seVe} disabled={buscando} onClick={() => setAbierta(!abierta)}>
          <Trofeo rareza={rareza} lado={21} /><span>{tx.album.rarezas[rareza]}</span><span className="suave">{eventos.length}</span><Icono id={seVe ? 'arriba' : 'abajo'} />
        </button>
      </h3>
      {seVe && (
        <Plegable>
          <ul className="secreto-lista">
            {eventos.map(({ ficha, variantes }) => {
              const { id } = ficha.sorpresa
              return (
                <li key={ficha.id}>
                  {variantes[0]!.nombre && <div className="secreto-grupo"><span>{ficha.titulo}</span><VerAviso {...ficha} /></div>}
                  <div className="secreto-grupo">
                    {variantes.map(({ forma, nombre }) => (
                      <button key={forma ?? 0} aria-pressed={pedida?.id === id && pedida.forma === forma} onClick={() => lanzar(id, forma)}>{nombre ? nombre[0]!.toUpperCase() + nombre.slice(1) : ficha.titulo}</button>
                    ))}
                    {!variantes[0]!.nombre && <VerAviso {...ficha} />}
                  </div>
                </li>
              )
            })}
          </ul>
        </Plegable>
      )}
    </section>
  )
}

/** Todos los eventos, de bronce a rubí. */
function EventosPorTrofeo({ pedida }: { pedida: Pedida }) {
  const [texto, setTexto] = useState('')
  const grupos = RAREZAS.map((rareza) => ({ rareza, eventos: buscarEventos(texto, rareza) })).filter((g) => g.eventos.length > 0)
  return (
    <section className="secreto-eventos" aria-label={tx.secreto.eventos}>
      <label className="campo">{tx.secreto.buscar}
        <input type="search" value={texto} maxLength={60} placeholder={tx.secreto.buscarEjemplo} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape' && texto) { e.stopPropagation(); setTexto('') } }} />
      </label>
      {grupos.map((g) => <EventosDe key={g.rareza} {...g} buscando={texto.trim() !== ''} pedida={pedida} />)}
      {grupos.length === 0 && <p className="suave">{tx.secreto.ninguno}</p>}
    </section>
  )
}

/** Todo lo que hace es de mentira y solo en el dibujo. Nada de lo que sale aquí llega al álbum. La lista sale del catálogo: un evento nuevo aparece solo. */
export default function PanelSecreto({ ahora, alCerrar }: { ahora: Date; alCerrar: () => void }) {
  const f = useSyncExternalStore(alForzar, leerForzado)
  const pruebas = useSyncExternalStore(alProbar, leerPruebas)
  const caja = useRef<HTMLElement>(null)
  useDespedida(caja)
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
  return (
    <aside ref={caja} className="secreto" tabIndex={-1} aria-label={tx.secreto.panel} onKeyDown={(e) => e.key === 'Escape' && alCerrar()}>
      <div className="secreto-titulo">
        <h2>{tx.secreto.titulo}</h2>
        <button className="boton-icono boton-discreto" autoFocus aria-label={tx.componentes.cerrar} onClick={alCerrar}><Icono id="cerrar" /></button>
      </div>
      <ProbarLogros />
      <EventosPorTrofeo pedida={f.sorpresa} />
      <label className="secreto-hora">
        <span>{tx.secreto.hora} <strong>{f.minutos === null ? tx.secreto.deVerdad : texto(f.minutos)}</strong></span>
        <input type="range" min={0} max={1435} step={5} value={f.minutos ?? ahora.getHours() * 60 + ahora.getMinutes()} onChange={(e) => forzar({ minutos: Number(e.target.value) })} />
      </label>
      <div className="secreto-grupo" role="group" aria-label={tx.secreto.tiempo}>
        {TIEMPOS.map((t) => <button key={t} aria-pressed={f.tiempo === t} onClick={() => forzar({ tiempo: t })}>{tx.paisaje.tiempos[t]}</button>)}
      </div>
      <div className="secreto-grupo" role="group" aria-label={tx.secreto.epoca}>
        {EPOCAS.map((e) => <button key={e} aria-pressed={f.epoca === e} onClick={() => forzar({ epoca: e })}>{tx.paisaje.epocas[e]}</button>)}
      </div>
      <label className="secreto-hora">
        <span>{tx.secreto.temperatura} <strong>{f.grados === null ? tx.secreto.deVerdad : `${f.grados}°`}</strong></span>
        <input type="range" min={-10} max={45} step={1} value={f.grados ?? 20} onChange={(e) => forzar({ grados: Number(e.target.value) })} />
      </label>
      <button className="boton boton-principal" disabled={!hayForzado(f)} onClick={volverALaRealidad}>{tx.secreto.volver}</button>
      <FuegosDePrueba />
      {quieto && <p className="suave">{tx.secreto.menosMovimiento}</p>}
      {/* El botón desaparece al pulsarlo: el foco se queda en el panel, y con él la tecla Escape. */}
      {pruebas.length > 0 && <PararPruebas quedan={pruebas.length} alParar={() => { pararPruebas(); caja.current?.focus({ preventScroll: true }) }} />}
    </aside>
  )
}
