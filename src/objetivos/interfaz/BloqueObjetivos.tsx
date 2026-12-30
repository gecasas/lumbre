import { useMemo, type CSSProperties } from 'react'
import { useApp } from '../../estado/contexto'
import { colorCss } from '../../habitos/colores'
import { Icono } from '../../navegacion/Icono'
import { enOrden, progresoDe } from '../progreso'
import { Escalera } from './Escalera'
import { PasoMarcable } from './PasoMarcable'
import { tx } from '../../idioma'

/** Cada objetivo con lo siguiente que hay que hacer. Los conseguidos no salen: están en su sección. */
export function BloqueObjetivos() {
  const { objetivos, abrir } = useApp()
  const vivos = useMemo(() => enOrden(objetivos).filter((o) => !progresoDe(o).completado), [objetivos])
  return (
    <section className="bloque" aria-labelledby="t-objetivos">
      <header className="bloque-titulo">
        <h2 id="t-objetivos">{tx.secciones.objetivos}</h2>
        <span className="suave">{vivos.length ? tx.objetivos.siguienteDeCada : tx.objetivos.todos}</span>
        <span className="bloque-acciones"><button className="boton-icono" aria-label={tx.objetivos.nuevo} title={tx.objetivos.nuevo} onClick={() => abrir({ cual: 'objetivo' })}><Icono id="mas" /></button></span>
      </header>
      {vivos.length > 0 && (
        <ul className="objetivos-hoy">
          {vivos.map((o) => {
            const { hechos, total, siguiente } = progresoDe(o)
            return (
              <li key={o.id} style={{ '--color': colorCss(o.color) } as CSSProperties}>
                <h3>{o.nombre} {total > 0 && <span className="suave">{tx.comun.nDe(hechos, total)}</span>}</h3>
                <Escalera pasos={o.pasos} />
                {siguiente ? <PasoMarcable paso={siguiente} pasos={o.pasos} conAviso /> : <button className="boton boton-suave" onClick={() => abrir({ cual: 'objetivo', id: o.id })}><Icono id="mas" />{tx.objetivos.dividirlo}</button>}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
