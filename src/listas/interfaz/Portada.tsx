import { useDeferredValue, useMemo, useState, type CSSProperties } from 'react'
import { Cifras } from '../../componentes/Cifras'
import { useApp } from '../../estado/contexto'
import { colorCss } from '../../habitos/colores'
import { Icono } from '../../navegacion/Icono'
import { plural } from '../../reloj/textos'
import { PLANTILLAS } from '../plantillas'
import { buscarEnTodas, repartir, ultimo } from '../ver'
import { Asa } from './Asa'
import { DibujoLista } from './DibujoLista'
import { Nota } from './Nota'
import { datosDe } from './textos'
import { useReordenar } from './useReordenar'
import { usa } from '../campos'

export function Portada() {
  const { tienda, listas, elementos, abrir, abrirLista } = useApp()
  const [texto, setTexto] = useState('')
  const [organizando, setOrganizando] = useState(false)
  const visibles = useMemo(() => listas.filter((l) => !l.archivada), [listas])
  const archivadas = listas.filter((l) => l.archivada)
  const porLista = useMemo(() => repartir(elementos), [elementos])
  const { vista, llevando, asa } = useReordenar(visibles.map((l) => l.id), (ids) => tienda.ordenarListas([...ids, ...archivadas.map((l) => l.id)]))
  const enOrden = vista.flatMap((id) => visibles.find((l) => l.id === id) ?? [])
  return (
    <main className="contenido contenido-seccion seccion-listas" key="portada">
      <header className="bloque-titulo">
        <h1>Listas</h1>
        {listas.length > 0 && (
          <span className="bloque-acciones">
            {visibles.length > 1 && !texto && <button className="boton boton-suave" aria-pressed={organizando} onClick={() => setOrganizando(!organizando)}><Icono id={organizando ? 'hecho' : 'editar'} />{organizando ? 'Listo' : 'Organizar'}</button>}
            <button className="boton boton-principal" onClick={() => abrir({ cual: 'lista' })}><Icono id="mas" />Nueva lista</button>
          </span>
        )}
      </header>
      {listas.length === 0 ? <SinListas /> : (
        <>
          {elementos.length > 0 && (
            <label className="campo listas-buscar">
              <span className="oculto">Buscar en todas las listas</span>
              <input type="search" value={texto} maxLength={100} placeholder="Buscar en todas las listas" onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setTexto('')} />
            </label>
          )}
          {texto.trim() ? <Hallazgos texto={texto} /> : (
            <ul className="listas" data-organizando={organizando && visibles.length > 1}>
              {enOrden.map((l) => {
                const suyos = porLista.get(l.id) ?? []
                const nuevo = ultimo(suyos)
                return (
                  <li key={l.id} data-orden={l.id} data-llevando={llevando === l.id} style={{ '--color': colorCss(l.color) } as CSSProperties}>
                    {organizando && visibles.length > 1 && <Asa id={l.id} nombre={l.nombre} mandos={asa(l.id)} />}
                    <button className="lista-portada" onClick={() => abrirLista(l.id)}>
                      <span className="lista-icono"><DibujoLista icono={l.icono} /></span>
                      <span className="lista-texto">
                        <strong>{l.nombre}</strong>
                        <span className="lista-ultimo">{nuevo ? <>Lo último, <em>{nuevo.nombre}</em></> : 'Aún no hay nada'}</span>
                      </span>
                      <span className="lista-cuantos"><Cifras texto={String(suyos.length)} escala={4} /><span className="oculto">{suyos.length === 1 ? 'elemento' : 'elementos'}</span></span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          {!texto.trim() && archivadas.length > 0 && (
            <>
              <h2 className="subtitulo">Archivadas</h2>
              <ul className="lista">
                {archivadas.map((l) => (
                  <li key={l.id}>
                    <span>{l.nombre} <span className="suave">{plural(porLista.get(l.id)?.length ?? 0, 'elemento', 'elementos')}</span></span>
                    <button className="boton boton-suave" onClick={() => tienda.cambiarLista({ ...l, archivada: false })}>Recuperar</button>
                    <button className="boton boton-suave" onClick={() => abrirLista(l.id)}>Ver</button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </main>
  )
}

/** La primera vez: qué es esto, y se empieza de un clic. */
function SinListas() {
  const { abrir } = useApp()
  return (
    <section className="listas-vacias">
      <p>¿Cómo se llamaba aquella película? ¿Y el sitio del arroz? Guárdalo aquí y no tendrás que acordarte.</p>
      <p className="suave">Empieza por una. Todo se puede cambiar después.</p>
      <ElegirPlantilla alElegir={(plantilla) => abrir({ cual: 'lista', plantilla })} />
    </section>
  )
}

export function ElegirPlantilla({ alElegir }: { alElegir: (id: string) => void }) {
  return (
    <ul className="plantillas">
      {PLANTILLAS.map((p, i) => (
        <li key={p.id} style={{ '--color': colorCss(p.color), '--i': i } as CSSProperties}>
          <button type="button" {...(i === 0 && { 'data-foco': '' })} onClick={() => alElegir(p.id)}>
            <span className="lista-icono"><DibujoLista icono={p.icono} /></span>
            <strong>{p.nombre}</strong>
            <small>{p.nota}</small>
          </button>
        </li>
      ))}
    </ul>
  )
}

const Datos = ({ texto }: { texto: string }) => (texto ? <span className="suave">{texto}</span> : null)

const POR_LISTA = 30
/** Lo encontrado en todas, agrupado por lista. */
export function Hallazgos({ texto }: { texto: string }) {
  const { listas, elementos, hoy, verElemento } = useApp()
  const tranquilo = useDeferredValue(texto)
  const porLista = useMemo(() => repartir(elementos), [elementos])
  const hallazgos = useMemo(() => buscarEnTodas(listas, porLista, tranquilo), [listas, porLista, tranquilo])
  if (!hallazgos.length) return <p className="suave vacio-seccion" role="status">Nada que se parezca a «{texto.trim()}». Prueba con menos letras.</p>
  return (
    <div className="hallazgos">
      {hallazgos.map(({ lista, elementos: suyos }) => (
        <section key={lista.id} style={{ '--color': colorCss(lista.color) } as CSSProperties}>
          <h2><DibujoLista icono={lista.icono} />{lista.nombre}<span className="suave">{suyos.length}</span></h2>
          <ul>
            {suyos.slice(0, POR_LISTA).map((e) => (
              <li key={e.id}>
                <button className="hallazgo" onClick={() => verElemento(e)}>
                  <strong>{e.nombre}</strong>
                  <Datos texto={datosDe(lista, e, hoy)} />
                  {usa(lista, 'nota') && e.nota !== null && <Nota nota={e.nota} escala={lista.escala} />}
                </button>
              </li>
            ))}
          </ul>
          {suyos.length > POR_LISTA && <p className="suave">Y {suyos.length - POR_LISTA} más. Escribe algo más para afinar.</p>}
        </section>
      ))}
    </div>
  )
}
