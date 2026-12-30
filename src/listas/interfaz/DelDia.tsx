import { useMemo, type CSSProperties } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { useApp } from '../../estado/contexto'
import { colorCss } from '../../habitos/colores'
import type { Fecha } from '../../reloj/fechas'
import { fechaLarga } from '../../reloj/textos'
import { delDia, type DelDia as Cosa } from '../resumen'
import { DibujoLista } from './DibujoLista'
import { tx } from '../../idioma'

const que = ({ lista, que: q }: Cosa): string => (q === 'hecho' ? lista.estadoHecho.toLowerCase() : tx.listas.apuntadoSolo)

function useDelDia(dia: Fecha): Cosa[] {
  const { listas, elementos } = useApp()
  return useMemo(() => delDia(listas, elementos, dia), [listas, elementos, dia])
}

const CABEN = 4
/** Una línea discreta con lo que se hizo o se apuntó ese día. No sale si no hay nada. */
export function LineaDelDia({ dia }: { dia: Fecha }) {
  const { abrir, verElemento } = useApp()
  const cosas = useDelDia(dia)
  if (!cosas.length) return null
  const resto = cosas.length - CABEN
  return (
    <p className="linea-listas">
      <span className="suave">{tx.listas.enTusListas}</span>
      {cosas.slice(0, CABEN).map((c) => <button key={c.elemento.id} type="button" className="de-lista" style={{ '--color': colorCss(c.lista.color) } as CSSProperties} onClick={() => verElemento(c.elemento)}><DibujoLista icono={c.lista.icono} /><span>{c.elemento.nombre}</span><small>{que(c)}</small></button>)}
      {resto > 0 && <button type="button" className="boton boton-suave" onClick={() => abrir({ cual: 'del-dia', dia })}>{tx.calendario.yMas(resto)}</button>}
    </p>
  )
}

/** En la semana solo cabe una: si hay más, abre las del día. */
export function EnLaSemana({ dia }: { dia: Fecha }) {
  const { abrir, verElemento } = useApp()
  const cosas = useDelDia(dia)
  const [primera] = cosas
  if (!primera) return null
  return (
    <button
      type="button" className="de-lista" style={{ '--color': colorCss(primera.lista.color) } as CSSProperties} title={cosas.map((c) => c.elemento.nombre).slice(0, 12).join(', ')}
      onClick={(e) => {
        // El hueco del día crea un evento: este clic no es para él.
        e.stopPropagation()
        if (cosas.length === 1) verElemento(primera.elemento)
        else abrir({ cual: 'del-dia', dia })
      }}
    >
      <DibujoLista icono={primera.lista.icono} /><span>{primera.elemento.nombre}</span>{cosas.length > 1 && <small>+{cosas.length - 1}</small>}
    </button>
  )
}

export function DelDia({ dia, alCerrar }: { dia: Fecha; alCerrar: () => void }) {
  const { verElemento } = useApp()
  const cosas = useDelDia(dia)
  return (
    <Dialogo titulo={tx.listas.enTusListas} alCerrar={alCerrar}>
      <p className="suave">{fechaLarga(dia)}</p>
      <ul className="del-dia">
        {cosas.map((c) => <li key={c.elemento.id}><button type="button" className="de-lista" style={{ '--color': colorCss(c.lista.color) } as CSSProperties} onClick={() => verElemento(c.elemento)}><DibujoLista icono={c.lista.icono} /><span>{c.elemento.nombre}</span><small>{c.lista.nombre}, {que(c)}</small></button></li>)}
      </ul>
    </Dialogo>
  )
}
