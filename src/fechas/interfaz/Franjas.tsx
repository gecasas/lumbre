import type { Franja } from '../especiales'
import { Adorno } from './Adorno'
import { periodoVacaciones } from './textos'
import { tx } from '../../idioma'

/** Las vacaciones, en la misma rejilla que los días. Con `alPulsar` llevan el nombre y se pueden abrir; sin él, son solo la raya. */
export function Franjas({ lista, primeraFila, alPulsar }: { lista: readonly Franja[]; primeraFila: number; alPulsar?: (id: number) => void }) {
  return lista.map(({ vacaciones: v, fila, columna, largo, empieza, acaba }) => {
    const comun = { className: 'tramo-vacaciones', 'data-empieza': empieza, 'data-acaba': acaba, style: { gridRow: fila + primeraFila, gridColumn: `${columna + 1} / span ${largo}` } }
    const clave = `${v.id}-${fila}`
    if (!alPulsar) return <i key={clave} {...comun} aria-hidden="true" />
    const texto = tx.fechas.vacacionesEn(v.nombre, periodoVacaciones(v))
    return (
      <button key={clave} {...comun} title={texto} aria-label={tx.comun.editarEste(texto)} onClick={(e) => { e.stopPropagation(); alPulsar(v.id) }}>
        {empieza && <Adorno dibujo="sombrilla" tinta />}
        <span>{v.nombre}</span>
      </button>
    )
  })
}
