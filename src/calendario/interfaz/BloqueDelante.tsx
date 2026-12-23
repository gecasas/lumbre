import { useMemo, type CSSProperties } from 'react'
import { Cifras } from '../../componentes/Cifras'
import { useApp } from '../../estado/contexto'
import { Icono } from '../../navegacion/Icono'
import type { Fecha } from '../../reloj/fechas'
import { cuando, diaCorto, plural } from '../../reloj/textos'
import { comparar, cuentaAtras, fin, proximos } from '../agenda'
import type { Evento } from '../tipos'
import { claseDe, Marca } from './clases'

const CUANTOS = 5
export const hayPorDelante = (eventos: readonly Evento[], hoy: Fecha, ahora: string): boolean => proximos(eventos, hoy, ahora, 1).length > 0

/** Hoy, lo que viene con su cuenta atrás. En otro día, lo que hay ese día: los futuros se pueden planificar. */
export function BloqueDelante({ dia, ahora }: { dia: Fecha; ahora: string }) {
  const { eventos, hoy, abrir, irASeccion } = useApp()
  const esHoy = dia === hoy
  const todos = useMemo(() => (esHoy ? proximos(eventos, hoy, ahora, Infinity) : eventos.filter((e) => e.fecha === dia).sort(comparar)), [eventos, esHoy, hoy, ahora, dia])
  const lista = esHoy ? todos.slice(0, CUANTOS) : todos
  return (
    <section className="bloque" aria-labelledby="t-delante">
      <header className="bloque-titulo">
        <h2 id="t-delante">{esHoy ? 'Por delante' : 'Este día'}</h2>
        {!lista.length && <span className="suave">Nada en el calendario</span>}
        <span className="bloque-acciones"><button className="boton-icono" aria-label="Añadir evento" title="Añadir evento" onClick={() => abrir({ cual: 'evento', rapido: dia })}><Icono id="mas" /></button></span>
      </header>
      {lista.length > 0 && (
        <ul className="delante">
          {lista.map((e) => {
            const falta = cuentaAtras(e, hoy, ahora)
            return (
              <li key={e.id} style={{ '--color': `var(--h-${claseDe(e.clase).color})` } as CSSProperties}>
                <button onClick={() => abrir({ cual: 'evento', id: e.id })}>
                  {esHoy && <span className="delante-falta" data-cerca={falta.numero === null || falta.texto !== 'días'}>{falta.numero !== null && <Cifras texto={String(falta.numero)} escala={3} />}{falta.numero === 1 && falta.texto === 'días' ? 'día' : falta.texto}</span>}
                  <span className="delante-texto">
                    <strong>{e.titulo}</strong>
                    <span className="suave"><Marca clase={e.clase} />{esHoy ? `${claseDe(e.clase).nombre}, ${(e.fecha === hoy ? (e.hora ? `a las ${e.hora}` : 'todo el día') : cuando(e.fecha, e.hora, hoy).replace(/^Mañana/, diaCorto(e.fecha)))}` : `${claseDe(e.clase).nombre}, ${e.hora ? `de ${e.hora} a ${fin(e).hora}` : 'todo el día'}`}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {todos.length > lista.length && <button className="boton boton-suave" onClick={() => irASeccion('calendario')}>{plural(todos.length - lista.length, 'evento más', 'eventos más')} en el calendario</button>}
    </section>
  )
}
