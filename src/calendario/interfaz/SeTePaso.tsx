import { useMemo, useState } from 'react'
import { useApp } from '../../estado/contexto'
import { Icono } from '../../navegacion/Icono'
import { sumarDias, type Fecha } from '../../reloj/fechas'
import { cuandoEnFrase } from '../../reloj/textos'
import { pasadas, recolocar } from '../agenda'
import type { Evento } from '../tipos'
import { tx } from '../../idioma'

/** Lo que vino de Cuando pueda y se quedó atrás. Una línea; si hay más, se despliegan. */
export function SeTePaso({ ahora }: { ahora: string }) {
  const { eventos, hoy } = useApp()
  const [todas, setTodas] = useState(false)
  const lista = useMemo(() => pasadas(eventos, hoy, ahora), [eventos, hoy, ahora])
  if (!lista.length) return null
  return (
    <section className="paso-atras" aria-label={tx.calendario.sePaso}>
      <ul>{(todas ? lista : lista.slice(0, 1)).map((e) => <Fila key={e.id} evento={e} hoy={hoy} ahora={ahora} />)}</ul>
      {lista.length > 1 && <button className="boton boton-suave" aria-expanded={todas} onClick={() => setTodas(!todas)}>{todas ? tx.calendario.verUna : tx.calendario.cosasMas(lista.length - 1)}</button>}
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
    cambiar(nuevo, tx.calendario.movido(e.titulo, cuandoEnFrase(fecha, nuevo.hora, hoy)))
  }
  const quitar = () => tienda.intentar(async (d) => {
    await d.borrarEvento(e.id)
    avisar({ texto: tx.calendario.quitado(e.titulo), deshacer: () => tienda.hacer((x) => x.guardarEvento({ ...e, id: null })) })
  })
  return (
    <li>
      <p><span className="suave">{tx.calendario.sePaso}</span> <strong>{e.titulo}</strong> <span className="suave">{cuandoEnFrase(e.fecha, e.hora, hoy)}</span></p>
      {/* Con otra clave los botones son otros: si no, el foco se quedaría en «Mañana». */}
      <span key={String(cambiando)} className="paso-atras-botones">
        {cambiando ? (
          <>
            <button className="boton" autoFocus onClick={() => llevarA(hoy)}>{tx.reloj.hoy}</button>
            <button className="boton" onClick={() => llevarA(sumarDias(hoy, 1))}>{tx.reloj.manana}</button>
            <button className="boton" onClick={() => { setCambiando(false); abrir({ cual: 'evento', id: e.id }) }}>{tx.calendario.otro}</button>
            <button className="boton-icono" aria-label={tx.calendario.noCambiar} title={tx.calendario.noCambiar} onClick={() => setCambiando(false)}><Icono id="cerrar" /></button>
          </>
        ) : (
          <>
            <button className="boton" onClick={() => cambiar({ ...e, tarea: 'hecha' }, tx.calendario.hecho(e.titulo))}>{tx.comun.hecho}</button>
            <button className="boton boton-suave" onClick={() => setCambiando(true)}>{tx.calendario.cambiarDia}</button>
            <button className="boton boton-suave" onClick={quitar}>{tx.comun.quitar}</button>
          </>
        )}
      </span>
    </li>
  )
}
