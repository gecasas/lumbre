import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { Abierto, useAbrirFuera } from '../../componentes/abrirFuera'
import { Dialogo } from '../../componentes/Dialogo'
import { despedir } from '../../componentes/movimiento'
import { Opciones } from '../../componentes/Opciones'
import { Plegable } from '../../componentes/Plegable'
import { mostrarEuros, paraEditarEuros } from '../../dinero/euros'
import { useApp } from '../../estado/contexto'
import { colorCss } from '../../habitos/colores'
import { Icono } from '../../navegacion/Icono'
import { cambiarEstado, estadosDe, estadoVisible, etiquetasDe, fechaHecho, leerEtiquetas, leerPrecio, leerValor, llano, mostrarValor, mover, paraEditarValor, problemaElemento, propiosActivos, ultimoOrden, usa } from '../campos'
import { enElMapa, leerEnlace, sitioDe } from '../enlaces'
import type { CampoFijo, Elemento, Lista } from '../tipos'
import { repetido } from '../ver'
import { DibujoLista } from './DibujoLista'
import { Favorito } from './Favorito'
import { ElegirNota } from './Nota'
import { entera } from './textos'
import { tx } from '../../idioma'

interface Props { lista: Lista; elemento: Elemento; editar?: string; alCerrar: () => void }

/** Se abre para leer. Estado, nota y favorito cambian ahí mismo; lo demás, en «Editar». */
export function DetalleElemento({ lista, elemento, editar, alCerrar }: Props) {
  const [editando, setEditando] = useState<string | null>(editar ?? null)
  return editando
    ? <Editar key="editar" lista={lista} elemento={elemento} foco={editando} alTerminar={() => setEditando(null)} alCerrar={alCerrar} />
    : <Leer key="leer" lista={lista} elemento={elemento} alEditar={setEditando} alCerrar={alCerrar} />
}

function Leer({ lista: l, elemento: e, alEditar, alCerrar }: { lista: Lista; elemento: Elemento; alEditar: (campo: string) => void; alCerrar: () => void }) {
  const { tienda, hoy, avisar } = useApp()
  const [moviendo, setMoviendo] = useState(false)
  const [abierto, abrirFuera] = useAbrirFuera(tienda.abrirEnlace)
  const hecho = fechaHecho(l, e)
  const datos: [string, ReactNode][] = []
  const faltan: [string, string][] = []
  const poner = (campo: string, nombre: string, hay: unknown, que: ReactNode) => { if (hay) datos.push([nombre, que]); else faltan.push([campo, nombre]) }
  if (usa(l, 'hecho') && (!usa(l, 'estado') || estadoVisible(l, e) === 'hecho')) poner('hecho', usa(l, 'estado') ? l.estadoHecho : tx.comun.hecho, hecho, hecho && entera(hecho))
  if (usa(l, 'ubicacion')) poner('ubicacion', tx.listas.campos.ubicacion, e.ubicacion, <>{e.ubicacion}<button type="button" className="boton boton-suave" onClick={() => abrirFuera(enElMapa(e.nombre, e.ubicacion))}><Icono id="sitio" />{tx.listas.buscarEnMapa}</button></>)
  if (usa(l, 'precio')) poner('precio', tx.listas.campos.precio, e.precio !== null, e.precio === 0 ? tx.listas.gratis : mostrarEuros(e.precio ?? 0))
  for (const c of propiosActivos(l)) poner(`propio${c.id}`, c.nombre, e.valores[c.id], mostrarValor(c.tipo, e.valores[c.id] ?? '', entera))
  if (usa(l, 'enlace')) poner('enlace', tx.listas.campos.enlace, e.enlace, <button type="button" className="boton boton-suave detalle-enlace" title={e.enlace} onClick={() => abrirFuera(e.enlace)}><Icono id="enlace" />{sitioDe(e.enlace)}</button>)
  if (usa(l, 'etiquetas')) poner('etiquetas', tx.listas.campos.etiquetas, e.etiquetas.length, <span className="etiquetas">{e.etiquetas.map((t) => <span key={t} className="chapa">{t}</span>)}</span>)
  if (usa(l, 'comentario') && !e.comentario) faltan.unshift(['comentario', tx.listas.campos.comentario])

  const borrar = () => {
    // Su sitio en la lista se despide: la copia sale de ahí y tiene que llevarse su color.
    const sitio = document.querySelector<HTMLElement>(`.seccion-listas [data-orden='${e.id}']`)
    if (sitio) {
      sitio.style.setProperty('--color', colorCss(l.color))
      despedir(sitio)
    }
    tienda.borrarElementos([e.id])
    alCerrar()
    avisar({ texto: tx.comun.borrado(e.nombre), deshacer: () => tienda.reponerElementos([e]) })
  }
  return (
    <Dialogo titulo={e.nombre} alCerrar={alCerrar}>
      <div className="detalle" style={{ '--color': colorCss(l.color) } as CSSProperties}>
        <p className="detalle-lista"><DibujoLista icono={l.icono} />{l.nombre}<span className="suave">{tx.listas.apuntadoEl(entera(e.apuntado))}</span></p>
        {(usa(l, 'estado') || usa(l, 'nota') || usa(l, 'favorito')) && (
          <div className="detalle-mandos">
            {usa(l, 'estado') && <Opciones nombre="estado-detalle" etiqueta={tx.listas.campos.estado} valor={estadoVisible(l, e)} opciones={estadosDe(l)} alCambiar={(estado) => tienda.cambiarElementos([cambiarEstado(e, estado, hoy)])} />}
            {usa(l, 'nota') && <ElegirNota nota={e.nota} escala={l.escala} etiqueta={tx.listas.campos.nota} alCambiar={(nota) => tienda.cambiarElementos([{ ...e, nota }])} />}
            {usa(l, 'favorito') && <Favorito puesto={e.favorito} nombre={e.nombre} alCambiar={(favorito) => tienda.cambiarElementos([{ ...e, favorito }])} />}
          </div>
        )}
        {usa(l, 'comentario') && e.comentario && <p className="detalle-comentario">{e.comentario}</p>}
        {datos.length > 0 && <dl className="detalle-datos">{datos.map(([nombre, que]) => <div key={nombre}><dt>{nombre}</dt><dd>{que}</dd></div>)}</dl>}
        {abierto && <Abierto {...abierto} />}
        {faltan.length > 0 && <p className="detalle-faltan">{faltan.map(([campo, nombre]) => <button key={campo} type="button" className="boton boton-suave" onClick={() => alEditar(campo)}><Icono id="mas" />{nombre}</button>)}</p>}
        {moviendo && <Mover lista={l} elemento={e} alCerrar={alCerrar} />}
        <footer className="dialogo-pie">
          <button type="button" className="boton boton-principal" data-foco onClick={() => alEditar('nombre')}><Icono id="editar" />{tx.comun.editar}</button>
          <button type="button" className="boton" onClick={alCerrar}>{tx.componentes.cerrar}</button>
          <span className="dialogo-aparte">
            <button type="button" className="boton boton-suave" aria-expanded={moviendo} onClick={() => setMoviendo(!moviendo)}>{tx.listas.mover}</button>
            <button type="button" className="boton boton-suave" onClick={borrar}>{tx.comun.borrar}</button>
          </span>
        </footer>
      </div>
    </Dialogo>
  )
}

function Mover({ lista, elemento: e, alCerrar }: { lista: Lista; elemento: Elemento; alCerrar: () => void }) {
  const { tienda, listas, elementos, avisar } = useApp()
  const otras = listas.filter((l) => l.id !== lista.id && !l.archivada)
  const a = (destino: Lista) => {
    tienda.cambiarElementos([mover(e, lista, destino, ultimoOrden(elementos.filter((x) => x.listaId === destino.id)))])
    alCerrar()
    avisar({ texto: tx.calendario.movido(e.nombre, destino.nombre), deshacer: () => tienda.cambiarElementos([e]) })
  }
  return (
    <Plegable>
      <div className="mover">
        {otras.length === 0 ? <p className="suave">{tx.listas.sinOtra}</p> : (
          <>
            <p className="suave">{tx.listas.loQueNoUse}</p>
            <div className="mover-listas">{otras.map((l) => <button key={l.id} type="button" className="boton" style={{ '--color': colorCss(l.color) } as CSSProperties} onClick={() => a(l)}><DibujoLista icono={l.icono} />{l.nombre}</button>)}</div>
          </>
        )}
      </div>
    </Plegable>
  )
}

function Editar({ lista: l, elemento: e, foco, alTerminar, alCerrar }: { lista: Lista; elemento: Elemento; foco: string; alTerminar: () => void; alCerrar: () => void }) {
  const { tienda, elementos, hoy } = useApp()
  const [b, setB] = useState(() => ({ ...e, estado: estadoVisible(l, e) }))
  const [precio, setPrecio] = useState(e.precio === null ? '' : paraEditarEuros(e.precio))
  const [etiquetas, setEtiquetas] = useState(e.etiquetas.join(', '))
  const [propios, setPropios] = useState<Record<number, string>>(() => Object.fromEntries(l.propios.map((c) => [c.id, paraEditarValor(c.tipo, e.valores[c.id] ?? '')])))
  const suyos = useMemo(() => elementos.filter((x) => x.listaId === l.id), [elementos, l.id])
  const usadas = useMemo(() => etiquetasDe(suyos).slice(0, 12), [suyos])
  const ya = repetido(suyos, b.nombre, e.id)
  const cambiar = (cambio: Partial<Elemento>) => setB({ ...b, ...cambio })
  const en = (campo: CampoFijo | 'nombre' | `propio${number}`) => (campo === foco ? { 'data-foco': '' } : {})

  const centimos = precio.trim() ? leerPrecio(precio) : null
  const enlace = b.enlace.trim() ? leerEnlace(b.enlace) : ''
  const activos = propiosActivos(l)
  const leidos = activos.map((c) => [c, leerValor(c.tipo, propios[c.id] ?? '')] as const)
  const malo = leidos.find(([, v]) => v === null)
  // Lo de los campos que no se ven se queda como estaba.
  const valores: Record<number, string> = { ...e.valores }
  for (const [c, v] of leidos) { if (v) valores[c.id] = v; else delete valores[c.id] }
  const nuevo: Elemento = { ...b, nombre: b.nombre.trim().replace(/\s+/g, ' '), comentario: b.comentario.trim(), ubicacion: b.ubicacion.trim(), hecho: b.hecho || null, precio: centimos, enlace: enlace ?? '', etiquetas: leerEtiquetas(etiquetas), valores }
  if (nuevo.estado === estadoVisible(l, e)) nuevo.estado = e.estado
  const problema = (usa(l, 'precio') && precio.trim() && centimos === null ? tx.listas.problema.precio : null) ?? (usa(l, 'enlace') && enlace === null ? tx.listas.problema.enlace : null) ?? (malo ? tx.listas.problema.numero(malo[0].nombre) : null) ?? problemaElemento(nuevo)
  const guardar = () => {
    tienda.cambiarElementos([nuevo])
    alTerminar()
  }
  return (
    <Dialogo titulo={tx.comun.editar} alCerrar={alCerrar}>
      <form className="formulario" style={{ '--color': colorCss(l.color) } as CSSProperties} onSubmit={(x) => { x.preventDefault(); if (!problema) guardar() }}>
        <label className="campo campo-ancho">{tx.comun.nombre}<input {...en('nombre')} value={b.nombre} maxLength={200} onChange={(x) => cambiar({ nombre: x.target.value })} />{ya && <small>{tx.listas.yaHayOtro}</small>}</label>
        {usa(l, 'estado') && <div className="campo campo-ancho">{tx.listas.campos.estado}<Opciones nombre="estado-editar" etiqueta={tx.listas.campos.estado} valor={b.estado} opciones={estadosDe(l)} alCambiar={(estado) => setB(cambiarEstado(b, estado, hoy))} /></div>}
        {usa(l, 'nota') && <div className="campo">{tx.listas.campos.nota}<ElegirNota nota={b.nota} escala={l.escala} etiqueta={tx.listas.campos.nota} alCambiar={(nota) => cambiar({ nota })} /></div>}
        {usa(l, 'hecho') && (!usa(l, 'estado') || b.estado === 'hecho') && <label className="campo">{tx.listas.campos.hecho}<input {...en('hecho')} type="date" min="1900-01-01" value={b.hecho ?? ''} onChange={(x) => cambiar({ hecho: x.target.value })} /></label>}
        {usa(l, 'comentario') && <label className="campo campo-ancho">{tx.listas.campos.comentario}<textarea {...en('comentario')} rows={4} value={b.comentario} maxLength={4000} onChange={(x) => cambiar({ comentario: x.target.value })} /></label>}
        {usa(l, 'ubicacion') && <label className="campo campo-ancho">{tx.listas.campos.ubicacion}<input {...en('ubicacion')} value={b.ubicacion} maxLength={200} placeholder={tx.listas.ejemploUbicacion} onChange={(x) => cambiar({ ubicacion: x.target.value })} /></label>}
        {usa(l, 'precio') && <label className="campo">{tx.listas.precioEnEuros}<input {...en('precio')} value={precio} maxLength={20} inputMode="decimal" placeholder={tx.dinero.ejemploCantidad} onChange={(x) => setPrecio(x.target.value)} /></label>}
        {activos.map((c) => <CampoPropio key={c.id} campo={c} valor={propios[c.id] ?? ''} foco={en(`propio${c.id}`)} alCambiar={(v) => setPropios({ ...propios, [c.id]: v })} />)}
        {usa(l, 'enlace') && <label className="campo campo-ancho">{tx.listas.campos.enlace}<input {...en('enlace')} value={b.enlace} maxLength={2000} placeholder="https://" onChange={(x) => cambiar({ enlace: x.target.value })} /></label>}
        {usa(l, 'etiquetas') && (
          <div className="campo campo-ancho">
            <label className="campo">{tx.listas.etiquetasComas}<input {...en('etiquetas')} value={etiquetas} maxLength={2000} placeholder={tx.listas.ejemploEtiquetas} onChange={(x) => setEtiquetas(x.target.value)} /></label>
            {usadas.length > 0 && (
              <span className="etiquetas-elegir">
                {usadas.map(({ etiqueta }) => {
                  const puestas = leerEtiquetas(etiquetas)
                  const esta = puestas.some((t) => llano(t) === llano(etiqueta))
                  return <button key={etiqueta} type="button" className="chapa" aria-pressed={esta} onClick={() => setEtiquetas((esta ? puestas.filter((t) => llano(t) !== llano(etiqueta)) : [...puestas, etiqueta]).join(', '))}>{etiqueta}</button>
                })}
              </span>
            )}
          </div>
        )}
        {problema && <p role="alert" className="error campo-ancho">{problema}</p>}
        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={problema !== null}>{tx.comun.guardar}</button>
          <button type="button" className="boton" onClick={alTerminar}>{tx.comun.cancelar}</button>
        </footer>
      </form>
    </Dialogo>
  )
}

function CampoPropio({ campo: c, valor, foco, alCambiar }: { campo: Lista['propios'][number]; valor: string; foco: object; alCambiar: (valor: string) => void }) {
  if (c.tipo === 'si_no' || c.tipo === 'opciones') {
    // Una opción que ya no está en la lista se sigue viendo: es lo que se escribió.
    const suyas = c.tipo === 'si_no' ? [['si', tx.comun.si], ['no', tx.comun.no]] as const : [...c.opciones, ...(valor && !c.opciones.includes(valor) ? [valor] : [])].map((o) => [o, o] as const)
    return <div className="campo campo-ancho">{c.nombre}<Opciones nombre={`propio${c.id}`} etiqueta={c.nombre} valor={valor} opciones={[['', tx.listas.sinDecir], ...suyas]} alCambiar={alCambiar} /></div>
  }
  return (
    <label className="campo">
      {c.nombre}
      <input {...foco} type={c.tipo === 'fecha' ? 'date' : 'text'} {...(c.tipo === 'fecha' && { min: '1900-01-01' })} {...(c.tipo === 'numero' && { inputMode: 'decimal' as const })} value={valor} maxLength={1000} onChange={(e) => alCambiar(e.target.value)} />
    </label>
  )
}
