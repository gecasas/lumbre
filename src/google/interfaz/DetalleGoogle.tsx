import type { CSSProperties } from 'react'
import { Marca } from '../../calendario/interfaz/clases'
import { Abierto, useAbrirFuera } from '../../componentes/abrirFuera'
import { Dialogo } from '../../componentes/Dialogo'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { colorCss } from '../../habitos/colores'
import { Icono } from '../../navegacion/Icono'
import { fechaLarga } from '../../reloj/textos'
import type { EventoGoogle } from '../tipos'
import { horasDe, paginaDe, paraOcultar } from '../ver'
import { tx } from '../../idioma'

/** Un evento de Google, para mirarlo. Todo lo que trae se pinta como texto. */
export function DetalleGoogle({ evento: e, alCerrar }: { evento: EventoGoogle; alCerrar: () => void }) {
  const { tienda, avisar } = useApp()
  const { ocupado, error, ejecutar } = useAccion()
  const [abierto, abrirFuera] = useAbrirFuera(tienda.abrirEnlace)
  const { calendario, ocurrencia: o, partes } = e.google
  const { ficha } = o
  const ocultar = (todo: boolean) => void ejecutar(async () => {
    const id = await tienda.hacer((d) => d.ocultarGoogle(paraOcultar(e, todo)))
    alCerrar()
    avisar({ texto: tx.google.detalle.ocultado(e.titulo, todo && ficha.repite), deshacer: () => tienda.hacer((d) => d.recuperarGoogle(id)) })
  })
  return (
    <Dialogo titulo={e.titulo} alCerrar={alCerrar}>
      <dl className="detalle-google">
        <dt>{tx.google.detalle.cuando}</dt>
        <dd>
          {o.desde === o.hasta || partes === 1 ? fechaLarga(o.desde) : tx.google.detalle.delAl(fechaLarga(o.desde), fechaLarga(o.hasta))}
          <span className="suave">{partes > 1 && o.hora ? tx.google.detalle.desdeLas(o.hora, o.horaFin!) : horasDe(o)}{partes > 1 && `, ${tx.comun.dias(partes)}`}{ficha.repite && tx.google.detalle.seRepite}</span>
        </dd>
        {ficha.lugar && <><dt>{tx.google.detalle.lugar}</dt><dd>{ficha.lugar}</dd></>}
        {ficha.descripcion && <><dt>{tx.google.detalle.descripcion}</dt><dd className="detalle-google-texto" tabIndex={ficha.descripcion.length > 400 ? 0 : undefined}>{ficha.descripcion}</dd></>}
        <dt>{tx.secciones.calendario}</dt>
        <dd className="con-marca" style={{ '--color': colorCss(calendario.color) } as CSSProperties}><Marca clase="google" />{calendario.nombre}</dd>
      </dl>
      <p className="suave">{tx.google.detalle.soloSeMira}</p>
      {abierto && <Abierto {...abierto} />}
      {error && <p role="alert" className="error">{error}</p>}
      <footer className="dialogo-pie">
        <button type="button" className="boton boton-principal" data-foco onClick={() => abrirFuera(paginaDe(e.fecha))}><Icono id="enlace" />{tx.google.detalle.verEnGoogle}</button>
        {ficha.repite ? (
          <>
            <button type="button" className="boton" disabled={ocupado} onClick={() => ocultar(false)}>{tx.google.detalle.ocultarDia}</button>
            <button type="button" className="boton" disabled={ocupado} onClick={() => ocultar(true)}>{tx.google.detalle.ocultarSerie}</button>
          </>
        ) : <button type="button" className="boton" disabled={ocupado} onClick={() => ocultar(true)}>{tx.google.detalle.ocultar}</button>}
      </footer>
    </Dialogo>
  )
}
