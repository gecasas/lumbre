import { useMemo, useState } from 'react'
import { useApp } from '../../estado/contexto'
import { Icono } from '../../navegacion/Icono'
import { sumarDias, type Fecha } from '../../reloj/fechas'
import { cuando, plural } from '../../reloj/textos'
import { pasadas, recolocar } from '../agenda'
import type { Evento } from '../tipos'

/** Lo que vino de Cuando pueda y se quedó atrás. Una línea; si hay más, se despliegan. */
export function SeTePaso({ ahora }: { ahora: string }) {
  const { eventos, hoy } = useApp()
  const [todas, setTodas] = useState(false)
  const lista = useMemo(() => pasadas(eventos, hoy, ahora), [eventos, hoy, ahora])
  if (!lista.length) return null
  return (
    <section className="paso-atras" aria-label="Se te pasó">
      <ul>{(todas ? lista : lista.slice(0, 1)).map((e) => <Fila key={e.id} evento={e} hoy={hoy} ahora={ahora} />)}</ul>
      {lista.length > 1 && <button className="boton boton-suave" aria-expanded={todas} onClick={() => setTodas(!todas)}>{todas ? 'Ver solo una' : `y ${plural(lista.length - 1, 'cosa más', 'cosas más')}`}</button>}
    </section>
  )
}

function Fila({ evento: e, hoy, ahora }: { evento: Evento; hoy: Fecha; ahora: string }) {
  const { tienda, abrir, avisar } = useApp()
  const [cambiando, setCambiando] = useState(false)
  const cambiar = (despues: Evento, texto: string) => {
    tienda.cambiarEvento(despues)
    avisar({ texto, deshacer: () => tienda.cambiarEvento(e) })
  }
  const llevarA = (fecha: Fecha) => {
    const nuevo = recolocar(e, fecha, hoy, ahora)
    cambiar(nuevo, `${e.titulo}, movido a ${cuando(fecha, nuevo.hora, hoy).toLowerCase()}.`)
  }
  const quitar = () => tienda.intentar(async (d) => {
    await d.borrarEvento(e.id)
    avisar({ texto: `Quitado: ${e.titulo}.`, deshacer: () => tienda.hacer((x) => x.guardarEvento({ ...e, id: null })) })
  })
  return (
    <li>
      <p><span className="suave">Se te pasó</span> <strong>{e.titulo}</strong> <span className="suave">{cuando(e.fecha, e.hora, hoy).toLowerCase()}</span></p>
      {/* Con otra clave los botones son otros: si no, el foco se quedaría en «Mañana». */}
      <span key={String(cambiando)} className="paso-atras-botones">
        {cambiando ? (
          <>
            <button className="boton" autoFocus onClick={() => llevarA(hoy)}>Hoy</button>
            <button className="boton" onClick={() => llevarA(sumarDias(hoy, 1))}>Mañana</button>
            <button className="boton" onClick={() => { setCambiando(false); abrir({ cual: 'evento', id: e.id }) }}>Otro día</button>
            <button className="boton-icono" aria-label="No cambiar el día" title="No cambiar el día" onClick={() => setCambiando(false)}><Icono id="cerrar" /></button>
          </>
        ) : (
          <>
            <button className="boton" onClick={() => cambiar({ ...e, tarea: 'hecha' }, `Hecho: ${e.titulo}.`)}>Hecho</button>
            <button className="boton boton-suave" onClick={() => setCambiando(true)}>Cambiar día</button>
            <button className="boton boton-suave" onClick={quitar}>Quitar</button>
          </>
        )}
      </span>
    </li>
  )
}
