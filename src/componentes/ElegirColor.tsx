import type { CSSProperties } from 'react'
import { COLORES, colorCss, NOMBRES_COLOR } from '../habitos/colores'
import { tx } from '../idioma'

export function ElegirColor({ color, alCambiar }: { color: string; alCambiar: (color: string) => void }) {
  return (
    <div className="campo">
      {tx.componentes.color}
      <div className="opciones iguales colores" role="radiogroup" aria-label={tx.componentes.color}>
        {COLORES.map((c) => (
          <label key={c} className="opcion" title={NOMBRES_COLOR[c]} style={{ '--color': colorCss(c) } as CSSProperties}>
            <input type="radio" name="color" aria-label={NOMBRES_COLOR[c]} checked={c === color} onChange={() => alCambiar(c)} />
            <span />
          </label>
        ))}
      </div>
    </div>
  )
}
