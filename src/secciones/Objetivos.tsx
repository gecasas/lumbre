import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Opciones } from '../componentes/Opciones'
import { Casilla } from '../componentes/Casilla'
import { Tachable } from '../componentes/Tachable'
import { useApp } from '../estado/contexto'
import { colorCss } from '../habitos/colores'
import { Icono } from '../navegacion/Icono'
import { Escalera } from '../objetivos/interfaz/Escalera'
import { PasoMarcable } from '../objetivos/interfaz/PasoMarcable'
import { marcarPaso } from '../objetivos/celebrar'
import { dibujarMapa, OBJETIVO, PASO } from '../objetivos/mapa'
import { enOrden, moverPaso, progresoDe } from '../objetivos/progreso'
import type { Objetivo } from '../objetivos/tipos'
import { plural } from '../reloj/textos'

export function Objetivos() {
  const { tienda, objetivos, ajustes, abrir } = useApp()
  const vista = ajustes.get('objetivos.vista') === 'mapa' ? 'mapa' : 'lista'
  const [organizando, setOrganizando] = useState(false)
  const visibles = useMemo(() => enOrden(objetivos), [objetivos])
  const archivados = objetivos.filter((o) => o.archivado)
  const mover = (i: number, salto: number) => {
    const orden = moverPaso(visibles, i, i + salto)
    tienda.intentar((d) => d.ordenarObjetivos([...orden, ...archivados].map((o) => o.id)))
  }
  return (
    <main className="contenido contenido-seccion">
      <header className="bloque-titulo">
        <h1>Objetivos</h1>
        <span className="bloque-acciones">
          {visibles.length > 0 && <Opciones nombre="vista" etiqueta="Vista" valor={vista} opciones={[['lista', 'Lista'], ['mapa', 'Mapa mental']]} alCambiar={(v) => tienda.ajustar('objetivos.vista', v === 'lista' ? null : v)} />}
          {vista === 'lista' && visibles.length > 1 && <button className="boton boton-suave" aria-pressed={organizando} onClick={() => setOrganizando(!organizando)}><Icono id={organizando ? 'hecho' : 'editar'} />{organizando ? 'Listo' : 'Organizar'}</button>}
          <button className="boton boton-principal" onClick={() => abrir({ cual: 'objetivo' })}><Icono id="mas" />Nuevo objetivo</button>
        </span>
      </header>
      {visibles.length === 0 ? (
        <p className="suave vacio-seccion">Piensa en algo que quieras conseguir y divídelo en pasos pequeños. En Hoy verás siempre el siguiente.</p>
      ) : vista === 'mapa' ? (
        <MapaMental objetivos={visibles} />
      ) : (
        <ul className="objetivos">
          {visibles.map((o, i) => {
            const p = progresoDe(o)
            return (
              <li key={o.id} style={{ '--color': colorCss(o.color) } as CSSProperties}>
                <header>
                  <div>
                    <h2>{o.nombre}</h2>
                    <p className="suave">{p.completado ? 'Conseguido' : p.total ? `${p.hechos} de ${plural(p.total, 'paso', 'pasos')}` : 'Sin pasos todavía'}</p>
                    {o.nota && <p>{o.nota}</p>}
                  </div>
                  <Escalera pasos={o.pasos} />
                  <span className="objetivo-acciones">
                    {organizando && (
                      <>
                        <button className="boton-icono" aria-label={`Adelantar ${o.nombre}`} disabled={i === 0} onClick={() => mover(i, -1)}><Icono id="izquierda" /></button>
                        <button className="boton-icono" aria-label={`Retrasar ${o.nombre}`} disabled={i === visibles.length - 1} onClick={() => mover(i, 1)}><Icono id="derecha" /></button>
                      </>
                    )}
                    <button className="boton-icono" aria-label={`Editar ${o.nombre}`} onClick={() => abrir({ cual: 'objetivo', id: o.id })}><Icono id="editar" /></button>
                  </span>
                </header>
                {o.pasos.length > 0 && <ol className="pasos">{o.pasos.map((paso) => <li key={paso.id}><PasoMarcable paso={paso} /></li>)}</ol>}
              </li>
            )
          })}
        </ul>
      )}
      {archivados.length > 0 && vista === 'lista' && (
        <>
          <h2 className="subtitulo">Archivados</h2>
          <ul className="lista">
            {archivados.map((o) => (
              <li key={o.id}>
                <span>{o.nombre}</span>
                <button className="boton boton-suave" onClick={() => tienda.intentar((d) => d.guardarObjetivo({ ...o, archivado: false }))}>Recuperar</button>
                <button className="boton boton-suave" onClick={() => abrir({ cual: 'objetivo', id: o.id })}>Editar</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}

function MapaMental({ objetivos }: { objetivos: readonly Objetivo[] }) {
  const { tienda, hoy, abrir } = useApp()
  const marco = useRef<HTMLDivElement>(null)
  const [ancho, setAncho] = useState(0)
  useLayoutEffect(() => {
    const medir = () => setAncho(marco.current!.clientWidth)
    medir()
    addEventListener('resize', medir)
    return () => removeEventListener('resize', medir)
  }, [])
  const mapa = useMemo(() => dibujarMapa(objetivos, ancho), [objetivos, ancho])
  return (
    <div ref={marco} className="mapa-marco">
      {ancho > 0 && (
        <div className="mapa" style={{ width: mapa.ancho, height: mapa.alto }}>
          <svg width={mapa.ancho} height={mapa.alto} shapeRendering="crispEdges" aria-hidden="true">
            {mapa.enlaces.map((e, i) => <path key={i} d={e.trazo} fill={e.color ? colorCss(e.color) : 'var(--linea)'} />)}
          </svg>
          <span className="mapa-centro" style={{ left: mapa.centro.x, top: mapa.centro.y }}><Icono id="objetivos" /></span>
          {mapa.ramas.map((r) => {
            const p = progresoDe(r.objetivo)
            return (
              <section key={r.objetivo.id} aria-label={r.objetivo.nombre} style={{ '--color': colorCss(r.objetivo.color) } as CSSProperties}>
                <button className="mapa-objetivo" data-hecho={p.completado} title={r.objetivo.nombre} style={{ left: r.x, top: r.y, width: OBJETIVO.ancho, height: OBJETIVO.alto }} aria-label={`Editar ${r.objetivo.nombre}`} onClick={() => abrir({ cual: 'objetivo', id: r.objetivo.id })}>
                  <strong>{r.objetivo.nombre}</strong>
                  <span>{p.total ? `${p.hechos} de ${p.total}` : 'Sin pasos'}</span>
                </button>
                {r.pasos.map(({ paso, x, y }) => (
                  <button key={paso.id} className="mapa-paso" aria-pressed={paso.hecho !== null} title={paso.texto} style={{ left: x, top: y, width: PASO.ancho, height: PASO.alto }} onClick={() => marcarPaso(tienda, paso.id, paso.hecho ? null : hoy)}>
                    <Casilla chica hecho={paso.hecho !== null} />
                    <Tachable hecho={paso.hecho !== null}>{paso.texto}</Tachable>
                  </button>
                ))}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
