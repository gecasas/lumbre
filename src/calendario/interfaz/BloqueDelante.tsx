import { useMemo, useState, type CSSProperties } from 'react'
import { Cifras } from '../../componentes/Cifras'
import { useApp } from '../../estado/contexto'
import { AvisoGoogle, useAvisosGoogle } from '../../google/interfaz/AvisoGoogle'
import { esDeGoogle, type EventoVisto } from '../../google/tipos'
import { unaVezCadaSerie } from '../../google/ver'
import { Icono } from '../../navegacion/Icono'
import { sumarDias, type Fecha } from '../../reloj/fechas'
import { cuando, diaCorto } from '../../reloj/textos'
import { comparar, cuentaAtras, proximos } from '../agenda'
import { colorDeEvento, MarcaDe, queEs } from './clases'
import { horarioDe, useAbrirEvento } from './TodoElDia'
import { tx } from '../../idioma'

const CUANTOS = 5
/** En otro día se ve todo; con un calendario de Google cargado, hasta aquí y el resto al pulsar. */
const EN_OTRO_DIA = 8
/** Los de Lumbre y los de Google. */
const useTodos = (): readonly EventoVisto[] => {
  const { eventos, google } = useApp()
  return useMemo(() => (google.eventos.length ? [...eventos, ...google.eventos] : eventos), [eventos, google.eventos])
}
/** Si hay algo que enseñar: un evento por venir o un calendario que necesita otro enlace. */
export function useHayPorDelante(ahora: string): boolean {
  const { hoy } = useApp()
  const todos = useTodos()
  const avisos = useAvisosGoogle().length > 0
  return useMemo(() => avisos || proximos(todos, hoy, ahora, 1).length > 0, [avisos, todos, hoy, ahora])
}

const cuandoEs = (e: EventoVisto, hoy: Fecha): string => {
  if (e.fecha === hoy) return e.hora ? tx.calendario.aLas(e.hora) : esDeGoogle(e) && e.google.partes > 1 ? horarioDe(e).toLowerCase() : tx.calendario.enTodoElDia
  // «Mañana» ya lo dice la cuenta atrás.
  return e.fecha === sumarDias(hoy, 1) ? [diaCorto(e.fecha), e.hora].filter(Boolean).join(', ') : cuando(e.fecha, e.hora, hoy)
}

/** Hoy, lo que viene con su cuenta atrás. En otro día, lo que hay ese día: los futuros se pueden planificar. */
export function BloqueDelante({ dia, ahora }: { dia: Fecha; ahora: string }) {
  const { hoy, abrir, irASeccion } = useApp()
  const eventos = useTodos()
  const abrirEvento = useAbrirEvento()
  const [entero, setEntero] = useState<Fecha | null>(null)
  const esHoy = dia === hoy
  const todos = useMemo(() => (esHoy ? unaVezCadaSerie(proximos(eventos, hoy, ahora, Infinity)) : eventos.filter((e) => e.fecha === dia).sort(comparar)), [eventos, esHoy, hoy, ahora, dia])
  const lista = esHoy ? todos.slice(0, CUANTOS) : entero === dia || todos.length <= EN_OTRO_DIA || !todos.some(esDeGoogle) ? todos : todos.slice(0, EN_OTRO_DIA - 1)
  const resto = todos.length - lista.length
  return (
    <section className="bloque" aria-labelledby="t-delante">
      <header className="bloque-titulo">
        <h2 id="t-delante">{esHoy ? tx.bloques.delante : tx.calendario.esteDia}</h2>
        {!lista.length && <span className="suave">{tx.calendario.nada}</span>}
        <span className="bloque-acciones"><button className="boton-icono" aria-label={tx.calendario.anadirEvento} title={tx.calendario.anadirEvento} onClick={() => abrir({ cual: 'evento', rapido: dia })}><Icono id="mas" /></button></span>
      </header>
      <AvisoGoogle />
      {lista.length > 0 && (
        <ul className="delante">
          {lista.map((e) => {
            const falta = cuentaAtras(e, hoy, ahora)
            return (
              <li key={e.id} style={{ '--color': colorDeEvento(e) } as CSSProperties}>
                <button onClick={() => abrirEvento(e)}>
                  {esHoy && <span className="delante-falta" data-cerca={falta.cerca}>{falta.numero !== null && <Cifras texto={String(falta.numero)} escala={3} />}{falta.texto}</span>}
                  <span className="delante-texto">
                    <strong>{e.titulo}</strong>
                    <span className="suave"><MarcaDe evento={e} />{`${queEs(e)}, ${esHoy ? cuandoEs(e, hoy) : horarioDe(e).toLowerCase()}`}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {resto > 0 && (esHoy
        ? <button className="boton boton-suave" onClick={() => irASeccion('calendario')}>{tx.calendario.masEnCalendario(resto)}</button>
        : <button className="boton boton-suave" onClick={() => setEntero(dia)}>{tx.calendario.verMas(resto)}</button>)}
    </section>
  )
}
