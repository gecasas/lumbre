import type { ReactNode } from 'react'

interface Props<T extends string | number> {
  nombre: string
  etiqueta: string
  valor: T
  opciones: readonly (readonly [T, ReactNode])[]
  alCambiar: (valor: T) => void
  deshabilitado?: boolean
}

/** Botones de elegir uno: por dentro son `radio`, así que las flechas del teclado funcionan solas. */
export function Opciones<T extends string | number>({ nombre, etiqueta, valor, opciones, alCambiar, deshabilitado }: Props<T>) {
  return (
    <div className="opciones" role="radiogroup" aria-label={etiqueta}>
      {opciones.map(([v, contenido]) => (
        <label key={v} className="opcion">
          <input type="radio" name={nombre} checked={v === valor} disabled={deshabilitado} onChange={() => alCambiar(v)} />
          <span>{contenido}</span>
        </label>
      ))}
    </div>
  )
}
