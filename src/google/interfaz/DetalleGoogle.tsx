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
    avisar({ texto: `${e.titulo}: ${todo && ficha.repite ? 'serie oculta' : 'oculto'} en Lumbre. En Google sigue igual.`, deshacer: () => tienda.hacer((d) => d.recuperarGoogle(id)) })
  })
  return (
    <Dialogo titulo={e.titulo} alCerrar={alCerrar}>
      <dl className="detalle-google">
        <dt>Cuándo</dt>
        <dd>
          {o.desde === o.hasta || partes === 1 ? fechaLarga(o.desde) : `Del ${fechaLarga(o.desde)} al ${fechaLarga(o.hasta)}`}
          <span className="suave">{partes > 1 && o.hora ? `Desde las ${o.hora} hasta las ${o.horaFin}` : horasDe(o)}{partes > 1 && `, ${partes} días`}{ficha.repite && '. Se repite'}</span>
        </dd>
        {ficha.lugar && <><dt>Lugar</dt><dd>{ficha.lugar}</dd></>}
        {ficha.descripcion && <><dt>Descripción</dt><dd className="detalle-google-texto" tabIndex={ficha.descripcion.length > 400 ? 0 : undefined}>{ficha.descripcion}</dd></>}
        <dt>Calendario</dt>
        <dd className="con-marca" style={{ '--color': colorCss(calendario.color) } as CSSProperties}><Marca clase="google" />{calendario.nombre}</dd>
      </dl>
      <p className="suave">Es de Google Calendar. En Lumbre solo se mira: para cambiarlo, hazlo allí.</p>
      {abierto && <Abierto {...abierto} />}
      {error && <p role="alert" className="error">{error}</p>}
      <footer className="dialogo-pie">
        <button type="button" className="boton boton-principal" data-foco onClick={() => abrirFuera(paginaDe(e.fecha))}><Icono id="enlace" />Ver ese día en Google</button>
        {ficha.repite ? (
          <>
            <button type="button" className="boton" disabled={ocupado} onClick={() => ocultar(false)}>Ocultar solo este día</button>
            <button type="button" className="boton" disabled={ocupado} onClick={() => ocultar(true)}>Ocultar toda la serie</button>
          </>
        ) : <button type="button" className="boton" disabled={ocupado} onClick={() => ocultar(true)}>Ocultar en Lumbre</button>}
      </footer>
    </Dialogo>
  )
}
