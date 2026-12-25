import { useMemo, type CSSProperties } from 'react'
import { useApp } from '../../estado/contexto'
import { colorCss } from '../../habitos/colores'
import { Icono } from '../../navegacion/Icono'
import { enOrden, progresoDe } from '../progreso'
import { Escalera } from './Escalera'
import { PasoMarcable } from './PasoMarcable'

/** Cada objetivo con lo siguiente que hay que hacer. Los conseguidos no salen: están en su sección. */
export function BloqueObjetivos() {
  const { objetivos, abrir } = useApp()
  const vivos = useMemo(() => enOrden(objetivos).filter((o) => !progresoDe(o).completado), [objetivos])
  return (
    <section className="bloque" aria-labelledby="t-objetivos">
      <header className="bloque-titulo">
        <h2 id="t-objetivos">Objetivos</h2>
        <span className="suave">{vivos.length ? 'El siguiente paso de cada uno' : 'Todos conseguidos'}</span>
        <span className="bloque-acciones"><button className="boton-icono" aria-label="Nuevo objetivo" title="Nuevo objetivo" onClick={() => abrir({ cual: 'objetivo' })}><Icono id="mas" /></button></span>
      </header>
      {vivos.length > 0 && (
        <ul className="objetivos-hoy">
          {vivos.map((o) => {
            const { hechos, total, siguiente } = progresoDe(o)
            return (
              <li key={o.id} style={{ '--color': colorCss(o.color) } as CSSProperties}>
                <h3>{o.nombre} {total > 0 && <span className="suave">{hechos} de {total}</span>}</h3>
                <Escalera pasos={o.pasos} />
                {siguiente ? <PasoMarcable paso={siguiente} pasos={o.pasos} conAviso /> : <button className="boton boton-suave" onClick={() => abrir({ cual: 'objetivo', id: o.id })}><Icono id="mas" />Dividirlo en pasos</button>}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
