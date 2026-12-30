import { useMemo, type CSSProperties } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { useApp } from '../../estado/contexto'
import { esDeGoogle, type EventoVisto } from '../../google/tipos'
import { horasDe } from '../../google/ver'
import type { Fecha } from '../../reloj/fechas'
import { fechaLarga } from '../../reloj/textos'
import { comparar, fin } from '../agenda'
import { colorDeEvento, MarcaDe, queEs } from './clases'
import { tx } from '../../idioma'

/** Lo que ocupa un evento ese día, dicho en corto: «de 10:00 a 11:30», «día 2 de 5». */
export function horarioDe(e: EventoVisto): string {
  if (esDeGoogle(e)) return e.google.partes > 1 ? tx.calendario.parte(e.google.parte, e.google.partes) : horasDe(e.google.ocurrencia)
  return e.hora ? tx.calendario.horas(e.hora, fin(e).hora!) : tx.calendario.todoElDia
}

/** Abre un evento: el de Lumbre, para editarlo; el de Google, para mirarlo. */
export function useAbrirEvento() {
  const { abrir } = useApp()
  return (e: EventoVisto) => abrir(esDeGoogle(e) ? { cual: 'google', id: e.id } : { cual: 'evento', id: e.id })
}

/** Todo lo de un día, uno debajo de otro: para cuando no cabe en el calendario. */
export function TodoElDia({ dia, alCerrar }: { dia: Fecha; alCerrar: () => void }) {
  const { eventos, google } = useApp()
  const abrirEvento = useAbrirEvento()
  const suyos = useMemo(() => [...eventos, ...google.eventos].filter((e) => e.fecha === dia).sort(comparar), [eventos, google.eventos, dia])
  return (
    <Dialogo titulo={tx.calendario.esteDia} alCerrar={alCerrar}>
      <p className="suave">{fechaLarga(dia)}</p>
      <ul className="delante todo-el-dia">
        {suyos.map((e) => (
          <li key={e.id} style={{ '--color': colorDeEvento(e) } as CSSProperties}>
            <button type="button" onClick={() => abrirEvento(e)}>
              <span className="delante-texto"><strong>{e.titulo}</strong><span className="suave"><MarcaDe evento={e} />{queEs(e)}. {horarioDe(e)}</span></span>
            </button>
          </li>
        ))}
      </ul>
    </Dialogo>
  )
}
