import { useState, type KeyboardEvent } from 'react'
import { DIAS, INICIALES } from '../reloj/textos'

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
      {INICIALES.map((letra, i) => (
        <label key={i} className="opcion" title={DIAS[i]}>
          <input
            type="checkbox"
            aria-label={DIAS[i]}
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
