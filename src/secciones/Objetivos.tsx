import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Asa } from '../componentes/Asa'
import { Opciones } from '../componentes/Opciones'
import { useReordenar } from '../componentes/useReordenar'
import { useApp } from '../estado/contexto'
import { colorCss } from '../habitos/colores'
import { Icono } from '../navegacion/Icono'
import { Escalera } from '../objetivos/interfaz/Escalera'
import { PasoMarcable } from '../objetivos/interfaz/PasoMarcable'
import { dibujarMapa, OBJETIVO, PASO } from '../objetivos/mapa'
import { enOrden, progresoDe } from '../objetivos/progreso'
import type { Objetivo } from '../objetivos/tipos'
import { tx } from '../idioma'

export function Objetivos() {
  const { tienda, objetivos, ajustes, abrir } = useApp()
  const vista = ajustes.get('objetivos.vista') === 'mapa' ? 'mapa' : 'lista'
  const [organizando, setOrganizando] = useState(false)
  const visibles = useMemo(() => enOrden(objetivos), [objetivos])
  const archivados = objetivos.filter((o) => o.archivado)
  const { mandos, mover } = useReordenar(visibles.map((o) => o.id), (ids) => tienda.ordenarObjetivos([...ids, ...archivados.map((o) => o.id)]))
  const enMano = organizando && visibles.length > 1
  return (
    <main className="contenido contenido-seccion">
      <header className="bloque-titulo">
        <h1>{tx.secciones.objetivos}</h1>
        <span className="bloque-acciones">
          {visibles.length > 0 && <Opciones nombre="vista" etiqueta={tx.comun.vista} valor={vista} opciones={[['lista', tx.objetivos.lista], ['mapa', tx.objetivos.mapa]]} alCambiar={(v) => tienda.ajustar('objetivos.vista', v === 'lista' ? null : v)} />}
          {vista === 'lista' && visibles.length > 1 && <button className="boton boton-suave" aria-pressed={organizando} onClick={() => setOrganizando(!organizando)}><Icono id={organizando ? 'hecho' : 'editar'} />{organizando ? tx.comun.listo : tx.comun.organizar}</button>}
          <button className="boton boton-principal" onClick={() => abrir({ cual: 'objetivo' })}><Icono id="mas" />{tx.objetivos.nuevo}</button>
        </span>
      </header>
      {visibles.length === 0 ? (
        <p className="suave vacio-seccion">{tx.objetivos.vacio}</p>
      ) : vista === 'mapa' ? (
        <MapaMental objetivos={visibles} />
      ) : (
        <ul className="objetivos" {...(enMano && mandos)}>
          {visibles.map((o, i) => {
            const p = progresoDe(o)
            return (
              <li key={o.id} data-orden={o.id} style={{ '--color': colorCss(o.color) } as CSSProperties}>
                <header>
                  <div>
                    <h2>{o.nombre}</h2>
                    <p className="suave">{p.completado ? tx.objetivos.conseguido : p.total ? tx.objetivos.progreso(p.hechos, p.total) : tx.objetivos.sinPasosAun}</p>
                    {o.nota && <p>{o.nota}</p>}
                  </div>
                  <Escalera pasos={o.pasos} />
                  <span className="objetivo-acciones">
                    {enMano && (
                      <>
                        <Asa nombre={o.nombre} />
                        <button className="boton-icono" aria-label={tx.tarjetas.adelantar(o.nombre)} disabled={i === 0} onClick={() => mover(o.id, i - 1)}><Icono id="izquierda" /></button>
                        <button className="boton-icono" aria-label={tx.tarjetas.retrasar(o.nombre)} disabled={i === visibles.length - 1} onClick={() => mover(o.id, i + 1)}><Icono id="derecha" /></button>
                      </>
                    )}
                    <button className="boton-icono" aria-label={tx.comun.editarEste(o.nombre)} onClick={() => abrir({ cual: 'objetivo', id: o.id })}><Icono id="editar" /></button>
                  </span>
                </header>
                {o.pasos.length > 0 && <ol className="pasos">{o.pasos.map((paso) => <li key={paso.id}><PasoMarcable paso={paso} pasos={o.pasos} /></li>)}</ol>}
              </li>
            )
          })}
        </ul>
      )}
      {archivados.length > 0 && vista === 'lista' && (
        <>
          <h2 className="subtitulo">{tx.habitos.archivados}</h2>
          <ul className="lista">
            {archivados.map((o) => (
              <li key={o.id}>
                <span>{o.nombre}</span>
                <button className="boton boton-suave" onClick={() => tienda.intentar((d) => d.guardarObjetivo({ ...o, archivado: false }))}>{tx.comun.recuperar}</button>
                <button className="boton boton-suave" onClick={() => abrir({ cual: 'objetivo', id: o.id })}>{tx.comun.editar}</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}

function MapaMental({ objetivos }: { objetivos: readonly Objetivo[] }) {
  const { abrir } = useApp()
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
                <button className="mapa-objetivo" data-hecho={p.completado} title={r.objetivo.nombre} style={{ left: r.x, top: r.y, width: OBJETIVO.ancho, height: OBJETIVO.alto }} aria-label={tx.comun.editarEste(r.objetivo.nombre)} onClick={() => abrir({ cual: 'objetivo', id: r.objetivo.id })}>
                  <strong>{r.objetivo.nombre}</strong>
                  <span>{p.total ? tx.comun.nDe(p.hechos, p.total) : tx.objetivos.sinPasos}</span>
                </button>
                {r.pasos.map(({ paso, x, y }) => (
                  <PasoMarcable key={paso.id} paso={paso} pasos={r.objetivo.pasos} enMapa={{ left: x, top: y, width: PASO.ancho, height: PASO.alto }} />
                ))}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
