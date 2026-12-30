import { useState, type KeyboardEvent } from 'react'
import { tx } from '../idioma'

/** Los siete días. Con el tabulador se entra una vez y dentro se va con las flechas: en una lista larga, si no, no se acaba nunca. */
export function ElegirDias({ etiqueta, dias, alCambiar }: { etiqueta: string; dias: number; alCambiar: (dias: number) => void }) {
  const [parada, setParada] = useState(0)
  const alPulsar = (e: KeyboardEvent<HTMLDivElement>) => {
    const salto = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!salto) return
    e.preventDefault()
    e.currentTarget.querySelectorAll('input')[(parada + salto + 7) % 7]!.focus()
  }
  return (
    <div className="opciones iguales" role="group" aria-label={etiqueta} onKeyDown={alPulsar}>
      {tx.reloj.iniciales.map((letra, i) => (
        <label key={i} className="opcion" title={tx.reloj.dias[i]}>
          <input
            type="checkbox"
            aria-label={tx.reloj.dias[i]}
            tabIndex={i === parada ? 0 : -1}
            checked={((dias >> i) & 1) === 1}
            onFocus={() => setParada(i)}
            // Quitar el último no hace nada: un hábito sin días no tendría sentido.
            onChange={() => alCambiar((dias ^ (1 << i)) || dias)}
          />
          <span>{letra}</span>
        </label>
      ))}
    </div>
  )
}
