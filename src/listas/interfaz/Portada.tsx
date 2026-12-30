import { useDeferredValue, useMemo, useState, type CSSProperties } from 'react'
import { Asa } from '../../componentes/Asa'
import { Cifras } from '../../componentes/Cifras'
import { useReordenar } from '../../componentes/useReordenar'
import { useApp } from '../../estado/contexto'
import { colorCss } from '../../habitos/colores'
import { Icono } from '../../navegacion/Icono'
import { PLANTILLAS } from '../plantillas'
import { buscarEnTodas, repartir, ultimo } from '../ver'
import { DibujoLista } from './DibujoLista'
import { Nota } from './Nota'
import { datosDe } from './textos'
import { usa } from '../campos'
import { tx } from '../../idioma'

export function Portada() {
  const { tienda, listas, elementos, abrir, abrirLista } = useApp()
  const [texto, setTexto] = useState('')
  const [organizando, setOrganizando] = useState(false)
  const visibles = useMemo(() => listas.filter((l) => !l.archivada), [listas])
  const archivadas = listas.filter((l) => l.archivada)
  const porLista = useMemo(() => repartir(elementos), [elementos])
  const { mandos } = useReordenar(visibles.map((l) => l.id), (ids) => tienda.ordenarListas([...ids, ...archivadas.map((l) => l.id)]))
  const enMano = organizando && visibles.length > 1
  return (
    <main className="contenido contenido-seccion seccion-listas" key="portada">
      <header className="bloque-titulo">
        <h1>{tx.secciones.listas}</h1>
        {listas.length > 0 && (
          <span className="bloque-acciones">
            {visibles.length > 1 && !texto && <button className="boton boton-suave" aria-pressed={organizando} onClick={() => setOrganizando(!organizando)}><Icono id={organizando ? 'hecho' : 'editar'} />{organizando ? tx.comun.listo : tx.comun.organizar}</button>}
            <button className="boton boton-principal" onClick={() => abrir({ cual: 'lista' })}><Icono id="mas" />{tx.listas.nuevaLista}</button>
          </span>
        )}
      </header>
      {listas.length === 0 ? <SinListas /> : (
        <>
          {elementos.length > 0 && (
            <label className="campo listas-buscar">
              <span className="oculto">{tx.listas.buscarEnTodas}</span>
              <input type="search" value={texto} maxLength={100} placeholder={tx.listas.buscarEnTodas} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setTexto('')} />
            </label>
          )}
          {texto.trim() ? <Hallazgos texto={texto} /> : (
            <ul className="listas" data-organizando={enMano} {...(enMano && mandos)}>
              {visibles.map((l) => {
                const suyos = porLista.get(l.id) ?? []
                const nuevo = ultimo(suyos)
                return (
                  <li key={l.id} data-orden={l.id} style={{ '--color': colorCss(l.color) } as CSSProperties}>
                    {enMano && <Asa nombre={l.nombre} />}
                    <button className="lista-portada" data-coger="" onClick={() => abrirLista(l.id)}>
                      <span className="lista-icono"><DibujoLista icono={l.icono} /></span>
                      <span className="lista-texto">
                        <strong>{l.nombre}</strong>
                        <span className="lista-ultimo">{nuevo ? <>{tx.listas.loUltimo} <em>{nuevo.nombre}</em></> : tx.listas.aunNada}</span>
                      </span>
                      <span className="lista-cuantos"><Cifras texto={String(suyos.length)} escala={4} /><span className="oculto">{tx.listas.elementosSolo(suyos.length)}</span></span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          {!texto.trim() && archivadas.length > 0 && (
            <>
              <h2 className="subtitulo">{tx.listas.archivadas}</h2>
              <ul className="lista">
                {archivadas.map((l) => (
                  <li key={l.id}>
                    <span>{l.nombre} <span className="suave">{tx.listas.elementos(porLista.get(l.id)?.length ?? 0)}</span></span>
                    <button className="boton boton-suave" onClick={() => tienda.cambiarLista({ ...l, archivada: false })}>{tx.comun.recuperar}</button>
                    <button className="boton boton-suave" onClick={() => abrirLista(l.id)}>{tx.listas.ver}</button>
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
      <p>{tx.listas.portada}</p>
      <p className="suave">{tx.listas.empiezaPorUna}</p>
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
            <strong>{tx.listas.plantillas[p.id].nombre}</strong>
            <small>{tx.listas.plantillas[p.id].nota}</small>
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
  if (!hallazgos.length) return <p className="suave vacio-seccion" role="status">{tx.listas.nadaParecido(texto.trim())}</p>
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
          {suyos.length > POR_LISTA && <p className="suave">{tx.listas.yMas(suyos.length - POR_LISTA)}</p>}
        </section>
      ))}
    </div>
  )
}
