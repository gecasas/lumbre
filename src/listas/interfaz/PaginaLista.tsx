import { startTransition, useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Opciones } from '../../componentes/Opciones'
import { Plegable } from '../../componentes/Plegable'
import { useReordenar } from '../../componentes/useReordenar'
import { useApp } from '../../estado/contexto'
import { colorCss } from '../../habitos/colores'
import { Icono } from '../../navegacion/Icono'
import { plural } from '../../reloj/textos'
import { elementoNuevo, estadosDe, estadoVisible, etiquetasDe, LARGO_NOMBRE, llano, ultimoOrden, usa } from '../campos'
import { sonVarias } from '../pegar'
import { pistasDe } from '../plantillas'
import { candidatos } from '../resumen'
import type { Elemento, Lista } from '../tipos'
import { filtrar, hayFiltro, ordenar, ordenesDe, ordenVisible, repetido, SIN_FILTRO, type Filtro } from '../ver'
import { DibujoLista } from './DibujoLista'
import { Ficha, Renglon } from './Filas'
import { corta } from './textos'

export function PaginaLista({ lista }: { lista: Lista }) {
  const { tienda, elementos, abrir, abrirLista } = useApp()
  const [filtro, setFiltro] = useState<Filtro>(SIN_FILTRO)
  const [abierto, setAbierto] = useState(false)
  const suyos = useMemo(() => elementos.filter((e) => e.listaId === lista.id), [elementos, lista.id])
  const pendientes = useMemo(() => candidatos(lista, suyos).length, [lista, suyos])
  // Al teclear manda el campo: la lista puede llegar un instante después.
  const tranquilo = useDeferredValue(filtro)
  const visibles = useMemo(() => ordenar(lista, filtrar(lista, suyos, tranquilo)), [lista, suyos, tranquilo])
  const cambiar = (cambio: Partial<Lista>) => tienda.cambiarLista({ ...lista, ...cambio })
  return (
    <main className="contenido contenido-seccion seccion-listas" key={lista.id} style={{ '--color': colorCss(lista.color) } as CSSProperties}>
      <button className="boton boton-suave lista-volver" onClick={() => abrirLista(null)}><Icono id="izquierda" />Listas</button>
      <header className="bloque-titulo lista-titulo">
        <span className="lista-icono"><DibujoLista icono={lista.icono} /></span>
        <h1>{lista.nombre}</h1>
        <span className="suave">{lista.archivada && 'Archivada. '}{suyos.length > 0 && plural(suyos.length, 'elemento', 'elementos')}</span>
        <span className="bloque-acciones">
          {pendientes > 1 && <button className="boton" onClick={() => abrir({ cual: 'elegir', id: lista.id })}><Icono id="dado" />Elige por mí</button>}
          {suyos.length > 0 && <button className="boton boton-suave" onClick={() => abrir({ cual: 'resumen', id: lista.id })}>Resumen</button>}
          <button className="boton boton-suave" onClick={() => abrir({ cual: 'lista', id: lista.id })}><Icono id="editar" />Editar lista</button>
        </span>
      </header>
      <AnadirRapido lista={lista} suyos={suyos} />
      {suyos.length === 0 ? <ListaVacia lista={lista} /> : (
        <>
          <div className="lista-barra">
            {usa(lista, 'estado') && (
              <Opciones
                nombre="filtro-estado" etiqueta="Estado" valor={filtro.estado ?? 'todos'} alCambiar={(v) => setFiltro({ ...filtro, estado: v === 'todos' ? null : v })}
                opciones={[['todos', <Cuantos nombre="Todo" n={suyos.length} />], ...estadosDe(lista).map(([e, nombre]) => [e, <Cuantos nombre={nombre} n={suyos.filter((x) => estadoVisible(lista, x) === e).length} />] as const)]}
              />
            )}
            <span className="lista-barra-derecha">
              <label className="campo">
                <span className="oculto">Buscar en la lista</span>
                <input type="search" value={filtro.texto} maxLength={100} placeholder="Buscar" onChange={(e) => setFiltro({ ...filtro, texto: e.target.value })} onKeyDown={(e) => e.key === 'Escape' && setFiltro({ ...filtro, texto: '' })} />
              </label>
              <button className="boton boton-suave" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>Ordenar y filtrar<Icono id={abierto ? 'arriba' : 'abajo'} /></button>
              <Opciones nombre="vista-lista" etiqueta="Vista" valor={lista.vista} opciones={[['compacta', 'Compacta'], ['fichas', 'Fichas']]} alCambiar={(vista) => cambiar({ vista })} />
            </span>
          </div>
          {abierto && <Filtros lista={lista} suyos={suyos} filtro={filtro} alFiltrar={setFiltro} alCambiar={cambiar} />}
          {hayFiltro({ ...filtro, estado: null }) && !abierto && (
            <p className="lista-filtrada suave">Hay un filtro puesto.<button className="boton boton-suave" onClick={() => setFiltro({ ...SIN_FILTRO, estado: filtro.estado, texto: filtro.texto })}>Quitarlo</button></p>
          )}
          {visibles.length === 0
            ? <p className="suave vacio-seccion" role="status">Nada coincide.<button className="boton boton-suave" onClick={() => setFiltro(SIN_FILTRO)}>Ver todo</button></p>
            : <Elementos key={lista.vista} lista={lista} visibles={visibles} entera={visibles.length === suyos.length} />}
        </>
      )}
    </main>
  )
}

const Cuantos = ({ nombre, n }: { nombre: string; n: number }) => <span className="cuantos">{nombre}<small>{n}</small></span>

const mayor = (es: readonly Elemento[]): number => es.reduce((a, e) => Math.max(a, e.id), 0)

const TANDA = 60
/** Pocas cada vez y sin prisa: si no, la página da un tirón mientras se desplaza o se lleva algo en la mano. */
const TANDA_CORTA = 24
/** Una lista larga entra por tandas: la siguiente se prepara antes de que se vea el final. */
function Elementos({ lista, visibles, entera }: { lista: Lista; visibles: readonly Elemento[]; entera: boolean }) {
  const { tienda, hoy, abrir } = useApp()
  const [cuantos, setCuantos] = useState(TANDA)
  // Los que ya estaban al abrir no entran como nuevos.
  const [conocido, setConocido] = useState(() => mayor(visibles))
  // Al abrir y al cambiar de vista entran una detrás de otra. Al buscar o filtrar, no: haría esperar.
  const [entrando, setEntrando] = useState(true)
  useEffect(() => {
    const espera = setTimeout(() => setEntrando(false), 700)
    return () => clearTimeout(espera)
  }, [])
  const fin = useRef<HTMLLIElement>(null)
  const quedan = visibles.length > cuantos
  useEffect(() => {
    if (!quedan) return
    const ojo = new IntersectionObserver((v) => v.some((x) => x.isIntersecting) && startTransition(() => setCuantos((n) => n + TANDA_CORTA)), { rootMargin: '1500px' })
    ojo.observe(fin.current!)
    return () => ojo.disconnect()
  }, [quedan, cuantos])
  const propio = ordenVisible(lista) === 'propio' && !lista.alReves && entera
  const { mandos } = useReordenar(useMemo(() => visibles.map((e) => e.id), [visibles]), tienda.ordenarElementos, {
    // Al cambiar de sitio, una entrada a medias volvería a empezar.
    alCoger: () => { setConocido(mayor(visibles)); setEntrando(false) },
  })
  const Uno = lista.vista === 'fichas' ? Ficha : Renglon
  return (
    <ul className={lista.vista === 'fichas' ? 'fichas' : 'renglones'} data-entra={entrando} {...(propio && mandos)}>
      {visibles.slice(0, cuantos).map((e, i) => <Uno key={e.id} lista={lista} elemento={e} hoy={hoy} tienda={tienda} abrir={abrir} conAsa={propio} turno={Math.min(i, 14)} nuevo={e.id > conocido} />)}
      {quedan && <li ref={fin} className="lista-fin" aria-hidden="true" />}
    </ul>
  )
}

function AnadirRapido({ lista, suyos }: { lista: Lista; suyos: readonly Elemento[] }) {
  const { tienda, hoy, abrir, avisar } = useApp()
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState<string | null>(null)
  const campo = useRef<HTMLInputElement>(null)
  const ya = useMemo(() => repetido(suyos, nombre), [suyos, nombre])
  const estados = estadosDe(lista)
  const anadir = () => {
    if (!nombre.trim()) return
    const e = elementoNuevo(lista, nombre, ultimoOrden(suyos), hoy)
    // El campo se vacía ya: se puede escribir el siguiente sin esperar.
    setNombre('')
    setError(null)
    campo.current?.focus()
    tienda.anadirElementos([e]).then(
      ([nuevo]) => avisar({ texto: `Añadido: ${e.nombre}.`, deshacer: () => tienda.borrarElementos([nuevo!.id]) }),
      (fallo: Error) => { setNombre(e.nombre); setError(`No se ha guardado. ${fallo.message}`) },
    )
  }
  return (
    <form className="anadir" onSubmit={(e) => { e.preventDefault(); anadir() }}>
      <label className="campo anadir-campo">
        <span className="oculto">Añadir a {lista.nombre}</span>
        <input
          ref={campo} value={nombre} maxLength={LARGO_NOMBRE} placeholder={`${pistasDe(lista.icono).pedir}…`} autoComplete="off" onChange={(e) => setNombre(e.target.value)}
          onPaste={(e) => {
            const texto = e.clipboardData.getData('text')
            if (!sonVarias(texto)) return
            e.preventDefault()
            abrir({ cual: 'pegar', id: lista.id, texto })
          }}
        />
      </label>
      <button className="boton boton-principal" disabled={!nombre.trim()}><Icono id="mas" />Añadir</button>
      <button type="button" className="boton boton-suave" onClick={() => abrir({ cual: 'pegar', id: lista.id })}>Pegar varias</button>
      {usa(lista, 'estado') && (
        <div className="anadir-estado">
          <span className="suave">Va a</span>
          <Opciones nombre="al-anadir" etiqueta="Con qué estado se añade" valor={estadoVisible(lista, { estado: lista.alAnadir })} opciones={estados} alCambiar={(alAnadir) => tienda.cambiarLista({ ...lista, alAnadir })} />
        </div>
      )}
      <p className="anadir-aviso suave" role="status">
        {error ? <span className="error">{error}</span> : ya && <>Ya tienes «{ya.nombre}», del {corta(ya.apuntado, hoy)}.<button type="button" className="boton boton-suave" onClick={() => abrir({ cual: 'elemento', id: ya.id })}>Verlo</button></>}
      </p>
    </form>
  )
}

function ListaVacia({ lista }: { lista: Lista }) {
  const { vacia, ejemplos } = pistasDe(lista.icono)
  return (
    <section className="lista-vacia">
      <p>{vacia}</p>
      <ul aria-label="Por ejemplo">{ejemplos.map((e, i) => <li key={e} style={{ '--i': i } as CSSProperties}><span>{e}</span></li>)}</ul>
      <p className="suave">Escribe un nombre arriba y pulsa Intro. Si ya tienes una lista en otro sitio, pégala entera.</p>
    </section>
  )
}

const MINIMAS = { estrellas: [[100, '5'], [80, '4 o más'], [60, '3 o más']], diez: [[90, '9 o más'], [70, '7 o más'], [50, '5 o más']] } as const

function Filtros({ lista, suyos, filtro, alFiltrar, alCambiar }: { lista: Lista; suyos: readonly Elemento[]; filtro: Filtro; alFiltrar: (f: Filtro) => void; alCambiar: (cambio: Partial<Lista>) => void }) {
  const etiquetas = useMemo(() => etiquetasDe(suyos).slice(0, 24), [suyos])
  const orden = ordenVisible(lista)
  return (
    <Plegable>
      <div className="filtros">
        <div className="campo">
          Ordenar por
          <span className="filtros-orden">
            <Opciones nombre="orden-lista" etiqueta="Ordenar por" valor={orden} opciones={ordenesDe(lista)} alCambiar={(ordenar) => alCambiar({ ordenar, alReves: false })} />
            {orden !== 'propio' && <button type="button" className="boton boton-suave" aria-pressed={lista.alReves} onClick={() => alCambiar({ alReves: !lista.alReves })}><Icono id={lista.alReves ? 'arriba' : 'abajo'} />Al revés</button>}
          </span>
          {orden === 'propio' && <small>Coge cualquiera y llévalo a su sitio, o usa las flechas del teclado en su asa. Se ordena con la lista entera a la vista.</small>}
        </div>
        {usa(lista, 'nota') && (
          <div className="campo">
            Nota
            <Opciones nombre="filtro-nota" etiqueta="Nota" valor={String(filtro.nota)} opciones={[['null', 'Cualquiera'], ...MINIMAS[lista.escala].map(([n, texto]) => [String(n), texto] as const), ['sin', 'Sin nota']]} alCambiar={(v) => alFiltrar({ ...filtro, nota: v === 'null' ? null : v === 'sin' ? 'sin' : Number(v) })} />
          </div>
        )}
        {usa(lista, 'etiquetas') && etiquetas.length > 0 && (
          <div className="campo">
            Etiqueta
            <span className="etiquetas-elegir">
              {etiquetas.map(({ etiqueta, veces }) => {
                const puesta = filtro.etiqueta !== null && llano(filtro.etiqueta) === llano(etiqueta)
                return <button key={etiqueta} type="button" className="chapa" aria-pressed={puesta} onClick={() => alFiltrar({ ...filtro, etiqueta: puesta ? null : etiqueta })}>{etiqueta}<small>{veces}</small></button>
              })}
            </span>
          </div>
        )}
        {usa(lista, 'favorito') && <label className="casilla-texto"><input type="checkbox" checked={filtro.favoritos} onChange={(e) => alFiltrar({ ...filtro, favoritos: e.target.checked })} /><span>Solo favoritos</span></label>}
      </div>
    </Plegable>
  )
}
